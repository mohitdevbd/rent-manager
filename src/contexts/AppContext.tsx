/**
 * App Context - Secure Version
 * 
 * SECURITY CHANGES:
 * 1. All data access goes through secure edge function API
 * 2. Authentication state managed via auth.ts (memory-only tokens)
 * 3. No direct Google Sheets access from frontend
 * 4. Role-based data access (owner sees all, tenant sees own data)
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Room, Tenant, Payment, ElectricityBill } from '@/types';
import { generateId } from '@/lib/id';
import {
  getSession,
  subscribeToSession,
  authenticatedRequest,
  AuthSession,
  clearSession
} from '@/lib/auth';

const QUICK_PAY_NOTE_PATTERN = /\[QP:(\d{4}-\d{2}-\d{2}):(\d+):(\d+)\]/g;

const getQuickPayAllocatedTotal = (notes?: string): number => {
  if (!notes) return 0;

  let totalAllocated = 0;
  const regex = new RegExp(QUICK_PAY_NOTE_PATTERN.source, 'g');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(notes)) !== null) {
    totalAllocated += Number(match[3]) || 0;
  }

  return totalAllocated;
};

const getResolvedPaidAmount = (
  amount: number,
  rawPaidAmount: unknown,
  rawStatus: unknown,
  notes?: string,
): number => {
  const parsedPaid = Number(rawPaidAmount);
  const paidFromField = Number.isFinite(parsedPaid) ? parsedPaid : (rawStatus === 'paid' ? amount : 0);
  const paidFromQuickPayNotes = getQuickPayAllocatedTotal(notes);

  return Math.min(amount, Math.max(0, paidFromField, paidFromQuickPayNotes));
};

// Deduplicate payments. Removes exact id duplicates and collapses payments that
// share (tenantId|month|type|amount) — keeps the one with highest paidAmount.
const dedupePayments = (list: Payment[]): Payment[] => {
  const byId = new Map<string, Payment>();
  for (const p of list) {
    const key = p.id || `${p.tenantId}|${p.month}|${p.type}|${p.amount}|${p.date}`;
    if (!byId.has(key)) byId.set(key, p);
  }

  const byCombo = new Map<string, Payment>();
  for (const p of byId.values()) {
    const combo = `${p.tenantId}|${p.month}|${p.type}|${p.amount}`;
    const existing = byCombo.get(combo);
    if (!existing) {
      byCombo.set(combo, p);
    } else {
      // Keep the most "complete" record (higher paidAmount, else earliest date)
      const winner = (p.paidAmount || 0) > (existing.paidAmount || 0) ? p : existing;
      byCombo.set(combo, winner);
    }
  }

  return Array.from(byCombo.values());
};

// Deduplicate electricity bills by (tenantId|month) — keep most recent reading
const dedupeElectricityBills = (list: ElectricityBill[]): ElectricityBill[] => {
  const byId = new Map<string, ElectricityBill>();
  for (const b of list) {
    const key = b.id || `${b.tenantId}|${b.month}|${b.totalAmount}`;
    if (!byId.has(key)) byId.set(key, b);
  }

  const byCombo = new Map<string, ElectricityBill>();
  for (const b of byId.values()) {
    const combo = `${b.tenantId}|${b.month}`;
    const existing = byCombo.get(combo);
    if (!existing) {
      byCombo.set(combo, b);
    } else {
      const winner = (b.currentReading || 0) >= (existing.currentReading || 0) ? b : existing;
      byCombo.set(combo, winner);
    }
  }

  return Array.from(byCombo.values());
};

interface AppContextType {
  rooms: Room[];
  tenants: Tenant[];
  payments: Payment[];
  electricityBills: ElectricityBill[];
  userRole: 'owner' | 'tenant' | null;
  currentTenantId: string | null;
  currentTenantName: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUserRole: (role: 'owner' | 'tenant' | null) => void;
  setCurrentTenantId: (id: string | null) => void;
  addRoom: (room: Omit<Room, 'id'>) => void;
  updateRoom: (id: string, room: Partial<Room>) => void;
  deleteRoom: (id: string) => void;
  addTenant: (tenant: Omit<Tenant, 'id'>, providedId?: string) => void;
  updateTenant: (id: string, tenant: Partial<Tenant>) => Promise<void>;
  deleteTenant: (id: string) => void;
  addPayment: (payment: Omit<Payment, 'id'>) => void;
  updatePayment: (id: string, payment: Partial<Payment>) => void;
  deletePayment: (id: string) => void;
  adjustFromAdvance: (paymentId: string, amount: number) => Promise<boolean>;
  addElectricityBill: (bill: Omit<ElectricityBill, 'id'>) => void;
  updateElectricityBill: (id: string, bill: Partial<ElectricityBill>) => void;
  deleteElectricityBill: (id: string) => void;
  generateMonthlyRent: (month?: string) => { generated: number; alreadyExists: number; skippedBeforeMoveIn: number; skippedCurrentMonth: number };
  syncWithSheets: () => Promise<void>;
  refreshData: () => Promise<void>;
  logout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [electricityBills, setElectricityBills] = useState<ElectricityBill[]>([]);
  const [userRole, setUserRole] = useState<'owner' | 'tenant' | null>(null);
  const [currentTenantId, setCurrentTenantId] = useState<string | null>(null);
  const [currentTenantName, setCurrentTenantName] = useState<string | null>(null);
  // Start with loading=true to prevent flash of login page on refresh
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize session from localStorage on mount (runs once)
  useEffect(() => {
    const session = getSession();
    if (session) {
      setIsAuthenticated(true);
      setUserRole(session.role);
      setCurrentTenantId(session.tenantId || null);
      setCurrentTenantName(session.tenantName || null);
    } else {
      // No session found, stop loading
      setIsLoading(false);
    }
    setIsInitialized(true);
  }, []);

  // Subscribe to session changes (for login/logout events AFTER initialization)
  useEffect(() => {
    if (!isInitialized) return;
    
    const unsubscribe = subscribeToSession((session: AuthSession | null) => {
      if (session) {
        setIsAuthenticated(true);
        setUserRole(session.role);
        setCurrentTenantId(session.tenantId || null);
        setCurrentTenantName(session.tenantName || null);
      } else {
        setIsAuthenticated(false);
        setUserRole(null);
        setCurrentTenantId(null);
        setCurrentTenantName(null);
        // Clear data on logout
        setRooms([]);
        setTenants([]);
        setPayments([]);
        setElectricityBills([]);
        setIsLoading(false);
      }
    });
    return unsubscribe;
  }, [isInitialized]);

  // Load data from secure API
  const loadData = useCallback(async () => {
    const session = getSession();
    if (!session) return;

    setIsLoading(true);
    setIsDataLoaded(false);
    try {
      if (session.role === 'owner') {
        const result = await authenticatedRequest<{
          rooms: Array<{ id: string; roomNumber?: string; name?: string; floor: string | number; rentAmount?: number; monthlyRent?: number; status: string; tenantId?: string }>;
          tenants: Array<{ id: string; name: string; phone: string; email?: string; roomId?: string; moveInDate?: string; advanceDeposit?: number; status?: string; isActive?: boolean; password?: string }>;
          payments: Array<Partial<Payment> & { id: string; tenantId: string; amount: number; date: string; month: string; status: string }>;
          electricity: Array<Partial<ElectricityBill> & { id: string; tenantId: string; month: string; status: string; totalAmount?: number }>;
          electricityBills?: ElectricityBill[];
        }>('getAllData');

        if (result.success && result.data) {
          const monthToYYYYMM = (value: unknown): string => {
            if (!value) return '';
            const s = String(value);
            // Already YYYY-MM
            if (/^\d{4}-\d{2}$/.test(s)) return s;
            // ISO date
            const d = new Date(s);
            if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 7);
            return s.slice(0, 7);
          };

          const parseMoveInMonth = (moveInDate?: string): string | null => {
            if (!moveInDate) return null;
            const dateStr = moveInDate.trim();
            let parsedDate: Date | null = null;

            // Try ISO format first (YYYY-MM-DD or full ISO)
            if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
              parsedDate = new Date(dateStr);
            }
            // Try DD/MM/YYYY or D/M/YYYY format
            else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
              const [dayStr, monthStr, yearStr] = dateStr.split('/');
              const day = parseInt(dayStr, 10);
              const month = parseInt(monthStr, 10);
              const year = parseInt(yearStr, 10);
              parsedDate = new Date(year, month - 1, day);
            }
            // Fallback
            else {
              parsedDate = new Date(dateStr);
            }

            if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
              const year = parsedDate.getFullYear();
              const monthNum = String(parsedDate.getMonth() + 1).padStart(2, '0');
              return `${year}-${monthNum}`;
            }
            return null;
          };

          const lastDayOfMonth = (yyyyMM: string): string => {
            if (!/^\d{4}-\d{2}$/.test(yyyyMM)) return new Date().toISOString().slice(0, 10);
            const [y, m] = yyyyMM.split('-').map(Number);
            const last = new Date(y, m, 0); // day 0 of next month
            return last.toISOString().slice(0, 10);
          };

          // Map backend field names to frontend expected names for rooms
          const mappedRooms: Room[] = (result.data.rooms || []).map(r => ({
            id: String(r.id),
            name: String(r.name || r.roomNumber || ''),
            floor: String(r.floor ?? ''),
            monthlyRent: r.monthlyRent ?? r.rentAmount ?? 0,
            status: (r.status === 'occupied' ? 'occupied' : 'available') as Room['status'],
            tenantId: r.tenantId ? String(r.tenantId) : undefined,
          }));

          // Map backend field names to frontend expected names for tenants
          const mappedTenants: Tenant[] = (result.data.tenants || []).map(t => {
            // roomId validation - must be a valid room ID (numeric), not email or other string
            let validRoomId: string | undefined = undefined;
            if (t.roomId) {
              const roomIdStr = String(t.roomId);
              const matchingRoom = (result.data.rooms || []).find(r => String(r.id) === roomIdStr);
              if (matchingRoom) validRoomId = roomIdStr;
            }

            // Map loginPin from backend to password for frontend
            const loginPin = (t as any).loginPin || t.password || '';

            return {
              id: String(t.id),
              name: t.name || '',
              email: t.email || '',
              phone: String(t.phone || ''),
              roomId: validRoomId,
              moveInDate: t.moveInDate || new Date().toISOString().split('T')[0],
              advanceDeposit: Number(t.advanceDeposit) || Number((t as any).advanceAmount) || 0,
              isActive: t.isActive ?? (t.status === 'active' || t.status === undefined || !t.status),
              password: loginPin,
            };
          });

          const tenantRoomIdByTenantId = new Map(mappedTenants.map(t => [t.id, t.roomId] as const));
          const tenantMoveInMonthByTenantId = new Map(mappedTenants.map(t => [t.id, parseMoveInMonth(t.moveInDate)] as const));

          const mappedPayments: Payment[] = (result.data.payments || []).map(p => {
            const tenantId = String(p.tenantId || '');
            const month = monthToYYYYMM(p.month);
            const amount = Number(p.amount) || 0;
            const notes = (p as any).notes ? String((p as any).notes) : undefined;
            const paidAmount = getResolvedPaidAmount(amount, (p as any).paidAmount, p.status, notes);
            const dueAmount = Math.max(0, amount - paidAmount);
            const status = dueAmount <= 0
              ? 'paid'
              : paidAmount > 0
                ? 'partial'
                : (p.status as Payment['status']) || 'pending';

            return {
              id: String(p.id || ''),
              tenantId,
              roomId: String((p as any).roomId ?? tenantRoomIdByTenantId.get(tenantId) ?? ''),
              type: ((p as any).type as Payment['type']) || 'rent',
              amount,
              paidAmount,
              dueAmount,
              date: String(p.date || ''),
              month: month || new Date().toISOString().slice(0, 7),
              status,
              notes,
            };
          });

          // Auto-clean invalid rent rows that were generated before tenant move-in month
          const cleanedPayments = mappedPayments.filter(p => {
            if (p.type !== 'rent') return true;
            const moveInMonth = tenantMoveInMonthByTenantId.get(p.tenantId);
            if (!moveInMonth) return true;
            return !(p.month < moveInMonth);
          });

          const removedInvalidCount = mappedPayments.length - cleanedPayments.length;
          if (removedInvalidCount > 0) {
            console.warn(`[rentflow] Removed ${removedInvalidCount} invalid rent payment(s) generated before move-in month.`);
          }

          // Deduplicate payments — same id OR same (tenantId|month|type|amount) combo
          const dedupedPayments = dedupePayments(cleanedPayments);
          const removedDupCount = cleanedPayments.length - dedupedPayments.length;
          if (removedDupCount > 0) {
            console.warn(`[rentflow] Removed ${removedDupCount} duplicate payment row(s).`);
          }

          const rawElectricity = (result.data.electricityBills || (result.data as any).electricity || []) as any[];
          const mappedBills: ElectricityBill[] = rawElectricity.map((b: any) => {
            const tenantId = String(b.tenantId || '');
            const month = monthToYYYYMM(b.month);
            return {
              id: String(b.id || ''),
              roomId: String(b.roomId ?? tenantRoomIdByTenantId.get(tenantId) ?? ''),
              tenantId,
              month: month || new Date().toISOString().slice(0, 7),
              previousReading: Number(b.previousReading) || 0,
              currentReading: Number(b.currentReading) || 0,
              unitsConsumed: Number(b.unitsConsumed) || 0,
              ratePerUnit: Number(b.ratePerUnit) || 0,
              totalAmount: Number(b.totalAmount) || 0,
              status: (String(b.status || 'pending') as ElectricityBill['status']) || 'pending',
              dueDate: String(b.dueDate || lastDayOfMonth(month || new Date().toISOString().slice(0, 7))),
            };
          });

          setRooms(mappedRooms);
          setTenants(mappedTenants);
          setPayments(dedupedPayments);
          setElectricityBills(dedupeElectricityBills(mappedBills));
          setIsDataLoaded(true);
        }
      } else if (session.role === 'tenant') {
        const result = await authenticatedRequest<{
          tenant: Tenant;
          room: { id: string; roomNumber?: string; name?: string; floor: string | number; rentAmount?: number; monthlyRent?: number; status: string } | undefined;
          payments: Array<Partial<Payment> & { id: string; tenantId: string; amount: number; date: string; month: string; status: string }>;
          electricity: Array<Partial<ElectricityBill> & { id: string; tenantId: string; month: string; status: string; totalAmount?: number }>;
          electricityBills?: ElectricityBill[];
        }>('getTenantData');

        if (result.success && result.data) {
          const monthToYYYYMM = (value: unknown): string => {
            if (!value) return '';
            const s = String(value);
            if (/^\d{4}-\d{2}$/.test(s)) return s;
            const d = new Date(s);
            if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 7);
            return s.slice(0, 7);
          };

          const parseMoveInMonth = (moveInDate?: string): string | null => {
            if (!moveInDate) return null;
            const dateStr = moveInDate.trim();
            let parsedDate: Date | null = null;

            if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
              parsedDate = new Date(dateStr);
            } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
              const [dayStr, monthStr, yearStr] = dateStr.split('/');
              const day = parseInt(dayStr, 10);
              const month = parseInt(monthStr, 10);
              const year = parseInt(yearStr, 10);
              parsedDate = new Date(year, month - 1, day);
            } else {
              parsedDate = new Date(dateStr);
            }

            if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
              const year = parsedDate.getFullYear();
              const monthNum = String(parsedDate.getMonth() + 1).padStart(2, '0');
              return `${year}-${monthNum}`;
            }
            return null;
          };

          const lastDayOfMonth = (yyyyMM: string): string => {
            if (!/^\d{4}-\d{2}$/.test(yyyyMM)) return new Date().toISOString().slice(0, 10);
            const [y, m] = yyyyMM.split('-').map(Number);
            const last = new Date(y, m, 0);
            return last.toISOString().slice(0, 10);
          };

          // Map backend field names to frontend expected names
          const mappedRoom: Room | undefined = result.data.room
            ? {
                id: String(result.data.room.id),
                name: result.data.room.name || result.data.room.roomNumber || '',
                floor: String(result.data.room.floor ?? ''),
                monthlyRent: result.data.room.monthlyRent ?? result.data.room.rentAmount ?? 0,
                status: (result.data.room.status === 'occupied' ? 'occupied' : 'available') as Room['status'],
              }
            : undefined;

          const rawTenant: any = result.data.tenant;
          const tenant: Tenant = {
            id: String(rawTenant.id),
            name: rawTenant.name || '',
            email: rawTenant.email || '',
            phone: String(rawTenant.phone || ''),
            roomId: rawTenant.roomId ? String(rawTenant.roomId) : undefined,
            moveInDate: rawTenant.moveInDate || new Date().toISOString().split('T')[0],
            advanceDeposit: Number(rawTenant.advanceDeposit) || Number(rawTenant.advanceAmount) || 0,
            isActive: rawTenant.isActive ?? (rawTenant.status === 'active' || rawTenant.status === undefined || !rawTenant.status),
            password: rawTenant.loginPin || rawTenant.password || '',
          };

          const tenantMoveInMonth = parseMoveInMonth(tenant.moveInDate);

          const mappedPayments: Payment[] = (result.data.payments || []).map(p => {
            const month = monthToYYYYMM(p.month);
            const amount = Number(p.amount) || 0;
            const notes = (p as any).notes ? String((p as any).notes) : undefined;
            const paidAmount = getResolvedPaidAmount(amount, (p as any).paidAmount, p.status, notes);
            const dueAmount = Math.max(0, amount - paidAmount);
            const status = dueAmount <= 0
              ? 'paid'
              : paidAmount > 0
                ? 'partial'
                : (p.status as Payment['status']) || 'pending';

            return {
              id: String(p.id || ''),
              tenantId: String(p.tenantId || tenant.id),
              roomId: String((p as any).roomId ?? tenant.roomId ?? ''),
              type: ((p as any).type as Payment['type']) || 'rent',
              amount,
              paidAmount,
              dueAmount,
              date: String(p.date || ''),
              month: month || new Date().toISOString().slice(0, 7),
              status,
              notes,
            };
          });

          const cleanedPayments = tenantMoveInMonth
            ? mappedPayments.filter(p => !(p.type === 'rent' && p.month < tenantMoveInMonth))
            : mappedPayments;

          const rawElectricity = (result.data.electricityBills || (result.data as any).electricity || []) as any[];
          const mappedBills: ElectricityBill[] = rawElectricity.map((b: any) => {
            const month = monthToYYYYMM(b.month);
            return {
              id: String(b.id || ''),
              roomId: String(b.roomId ?? tenant.roomId ?? ''),
              tenantId: String(b.tenantId || tenant.id),
              month: month || new Date().toISOString().slice(0, 7),
              previousReading: Number(b.previousReading) || 0,
              currentReading: Number(b.currentReading) || 0,
              unitsConsumed: Number(b.unitsConsumed) || 0,
              ratePerUnit: Number(b.ratePerUnit) || 0,
              totalAmount: Number(b.totalAmount) || 0,
              status: (String(b.status || 'pending') as ElectricityBill['status']) || 'pending',
              dueDate: String(b.dueDate || lastDayOfMonth(month || new Date().toISOString().slice(0, 7))),
            };
          });

          setRooms(mappedRoom ? [mappedRoom] : []);
          setTenants([tenant]);
          setPayments(dedupePayments(cleanedPayments));
          setElectricityBills(dedupeElectricityBills(mappedBills));
          setIsDataLoaded(true);
        }
      }
    } catch {
      // Error loading data - session may be invalid
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Track if auto-rent has been generated for current session
  const [autoRentGenerated, setAutoRentGenerated] = useState(false);

  // Load data when authenticated (only after initialization)
  useEffect(() => {
    if (isInitialized && isAuthenticated) {
      loadData();
    }
  }, [isInitialized, isAuthenticated, loadData]);

  // Auto-generate PREVIOUS month's rent when owner logs in (only once per session)
  // Business rule: Rent for a month can only be generated once that month has fully passed
  useEffect(() => {
    if (!isAuthenticated || userRole !== 'owner' || autoRentGenerated) return;
    if (tenants.length === 0 || rooms.length === 0) return; // Wait for data to load
    
    const now = new Date();
    // Generate for PREVIOUS month and earlier (current month hasn't ended yet)
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const activeTenants = tenants.filter(t => t.isActive && t.roomId);
    const newPayments: Payment[] = [];

    for (const tenant of activeTenants) {
      const room = rooms.find(r => r.id === tenant.roomId);
      if (!room) continue;

      // Parse moveInDate -> moveInMonth (YYYY-MM)
      let moveInMonth: string | null = null;
      if (tenant.moveInDate) {
        const parsedDate = new Date(tenant.moveInDate.trim());
        if (!isNaN(parsedDate.getTime())) {
          moveInMonth = `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}`;
        }
      }
      if (!moveInMonth) continue;

      // Iterate from move-in month through previous month, backfill any missing rent
      const [smY, smM] = moveInMonth.split('-').map(Number);
      const [emY, emM] = previousMonth.split('-').map(Number);
      let y = smY;
      let m = smM;
      while (y < emY || (y === emY && m <= emM)) {
        const targetMonth = `${y}-${String(m).padStart(2, '0')}`;
        const existingRent = payments.some(
          p => p.tenantId === tenant.id && p.month === targetMonth && p.type === 'rent'
        );
        if (!existingRent) {
          newPayments.push({
            id: `${generateId()}-${tenant.id}-${targetMonth}`,
            tenantId: tenant.id,
            roomId: room.id,
            type: 'rent',
            amount: room.monthlyRent,
            paidAmount: 0,
            dueAmount: room.monthlyRent,
            date: new Date().toISOString().split('T')[0],
            month: targetMonth,
            status: 'pending',
            notes: 'Auto-generated monthly rent',
          });
        }
        m++;
        if (m > 12) { m = 1; y++; }
      }
    }

    if (newPayments.length > 0) {
      setPayments(prev => [...prev, ...newPayments]);
      setHasChanges(true);
    }

    setAutoRentGenerated(true);
  }, [isAuthenticated, userRole, tenants, rooms, payments, autoRentGenerated]);

  // Helper to normalize date to YYYY-MM-DD format (removes time component)
  const formatDateOnly = (dateStr: string | undefined): string => {
    if (!dateStr) return '';
    // If already in YYYY-MM-DD format, return as-is
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    // If ISO format with T (e.g., 2025-10-25T18:00:00.000Z), extract date part
    if (dateStr.includes('T')) return dateStr.split('T')[0];
    // Try parsing and formatting
    const d = new Date(dateStr);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
    return dateStr;
  };

  // Helper to normalize month to YYYY-MM format
  const formatMonthOnly = (monthStr: string | undefined): string => {
    if (!monthStr) return '';
    // If already in YYYY-MM format, return as-is
    if (/^\d{4}-\d{2}$/.test(monthStr)) return monthStr;
    // If date format, extract YYYY-MM
    if (/^\d{4}-\d{2}-\d{2}/.test(monthStr)) return monthStr.substring(0, 7);
    // If ISO format with T, extract YYYY-MM
    if (monthStr.includes('T')) return monthStr.split('T')[0].substring(0, 7);
    // Try parsing
    const d = new Date(monthStr);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().substring(0, 7);
    }
    return monthStr;
  };

  // Sync data to backend (debounced)
  const syncToBackend = useCallback(async () => {
    const session = getSession();
    if (!session || session.role !== 'owner') return;

    // SAFETY: Never overwrite backend with empty/partial state while initial load is pending.
    if (!isDataLoaded) return;

    try {
      // Backend expects data wrapped in 'data' property
      await authenticatedRequest('saveAllData', {
        data: {
          rooms: rooms.map(r => ({
            id: r.id,
            roomNumber: r.name, // Backend expects roomNumber
            floor: r.floor,
            rentAmount: r.monthlyRent, // Backend expects rentAmount
            status: r.status,
          })),
          tenants: tenants.map(t => ({
            id: t.id,
            name: t.name,
            phone: t.phone,
            roomId: t.roomId || '',
            moveInDate: formatDateOnly(t.moveInDate), // Ensure YYYY-MM-DD format
            advanceAmount: t.advanceDeposit || 0,
            // Preserve tenant PIN in bulk sync so it never gets wiped on unrelated updates (e.g., picture/profile edits)
            loginPin: t.password || '',
          })),
          payments: payments.map(p => ({
            id: p.id,
            tenantId: p.tenantId,
            roomId: p.roomId || '',
            type: p.type || 'rent',
            amount: p.amount,
            paidAmount: p.paidAmount,
            dueAmount: p.dueAmount,
            date: formatDateOnly(p.date), // Ensure YYYY-MM-DD format
            month: formatMonthOnly(p.month), // Ensure YYYY-MM format
            status: p.status,
            notes: p.notes || '',
          })),
          electricity: electricityBills.map(b => ({
            id: b.id,
            tenantId: b.tenantId,
            roomId: b.roomId || '',
            month: formatMonthOnly(b.month), // Ensure YYYY-MM format
            previousReading: b.previousReading,
            currentReading: b.currentReading,
            unitsConsumed: b.unitsConsumed,
            ratePerUnit: b.ratePerUnit,
            totalAmount: b.totalAmount,
            status: b.status,
            dueDate: formatDateOnly(b.dueDate), // Ensure YYYY-MM-DD format
          })),
        }
      });
      // Data synced successfully
    } catch {
      // Sync failed - will retry on next change
    }
  }, [rooms, tenants, payments, electricityBills, isDataLoaded]);

  // Auto-sync when data changes (debounced)
  useEffect(() => {
    if (!hasChanges || !isAuthenticated || userRole !== 'owner') return;
    
    const timeoutId = setTimeout(() => {
      syncToBackend();
      setHasChanges(false);
    }, 1000);
    
    return () => clearTimeout(timeoutId);
  }, [hasChanges, isAuthenticated, userRole, syncToBackend]);

  // Mark data as changed
  const markChanged = () => setHasChanges(true);

  // Room operations
  const addRoom = (room: Omit<Room, 'id'>) => {
    const id = generateId();
    setRooms(prev => [...prev, { ...room, id }]);
    markChanged();

    // Persist immediately (prevents loss on refresh/redeploy before debounce sync)
    void authenticatedRequest('addRoom', {
      room: {
        id,
        roomNumber: room.name,
        floor: room.floor,
        rentAmount: room.monthlyRent,
        status: room.status,
      },
    });
  };

  const updateRoom = (id: string, roomData: Partial<Room>) => {
    setRooms(prev => {
      const updated = prev.map(room => room.id === id ? { ...room, ...roomData } : room);

      const merged = updated.find(r => r.id === id);
      if (merged) {
        void authenticatedRequest('updateRoom', {
          roomId: id,
          room: {
            id,
            roomNumber: merged.name,
            floor: merged.floor,
            rentAmount: merged.monthlyRent,
            status: merged.status,
          },
        });
      }

      return updated;
    });
    markChanged();
  };

  const deleteRoom = (id: string) => {
    setRooms(prev => prev.filter(room => room.id !== id));
    markChanged();

    void authenticatedRequest('deleteRoom', { roomId: id });
  };

  // Tenant operations
  const addTenant = (tenant: Omit<Tenant, 'id'>, providedId?: string) => {
    const newTenant = { ...tenant, id: providedId || generateId() };
    
    // Validate room is not already occupied by another tenant
    if (tenant.roomId) {
      const existingTenantWithRoom = tenants.find(t => t.roomId === tenant.roomId);
      if (existingTenantWithRoom) {
        console.warn(`Room ${tenant.roomId} already assigned to tenant ${existingTenantWithRoom.id}`);
        // Clear roomId to prevent duplicate assignment
        newTenant.roomId = undefined;
      } else {
        updateRoom(tenant.roomId, { status: 'occupied', tenantId: newTenant.id });
      }
    }
    
    setTenants(prev => [...prev, newTenant]);
    markChanged();
  };

  const updateTenant = async (id: string, tenantData: Partial<Tenant>) => {
    const existingTenant = tenants.find(t => t.id === id);
    
    // Validate new room is not already occupied by another tenant
    if (tenantData.roomId && existingTenant && tenantData.roomId !== existingTenant.roomId) {
      const otherTenantWithRoom = tenants.find(t => t.id !== id && t.roomId === tenantData.roomId);
      if (otherTenantWithRoom) {
        console.warn(`Room ${tenantData.roomId} already assigned to tenant ${otherTenantWithRoom.id}`);
        // Don't allow this room assignment
        delete tenantData.roomId;
      }
    }
    
    // Handle room changes - update room statuses
    if (existingTenant) {
      // If tenant had a previous room and it's changing, mark old room as available
      if (existingTenant.roomId && tenantData.roomId !== undefined && existingTenant.roomId !== tenantData.roomId) {
        updateRoom(existingTenant.roomId, { status: 'available', tenantId: undefined });
      }
      // If new room is assigned, mark it as occupied
      if (tenantData.roomId && tenantData.roomId !== existingTenant.roomId) {
        updateRoom(tenantData.roomId, { status: 'occupied', tenantId: id });
      }
    }
    
    // Update local state immediately
    const updatedTenant = { ...existingTenant, ...tenantData };
    setTenants(prev => prev.map(tenant => tenant.id === id ? { ...tenant, ...tenantData } : tenant));
    
    // Also call backend API to persist the update (especially for PIN/password)
    try {
      await authenticatedRequest('updateTenant', {
        tenant: {
          id,
          name: updatedTenant.name || '',
          phone: updatedTenant.phone || '',
          roomId: updatedTenant.roomId || '',
          moveInDate: formatDateOnly(updatedTenant.moveInDate), // Ensure YYYY-MM-DD format
          advanceAmount: updatedTenant.advanceDeposit || 0,
          loginPin: tenantData.password || existingTenant?.password || '',
        }
      });
    } catch (error) {
      console.error('Failed to update tenant in backend:', error);
    }
    
    markChanged();
  };

  const deleteTenant = (id: string) => {
    const tenant = tenants.find(t => t.id === id);
    if (tenant?.roomId) {
      updateRoom(tenant.roomId, { status: 'available', tenantId: undefined });
    }

    // Cascade: delete all payments belonging to this tenant
    const tenantPayments = payments.filter(p => p.tenantId === id);
    if (tenantPayments.length > 0) {
      setPayments(prev => prev.filter(p => p.tenantId !== id));
      tenantPayments.forEach(p => {
        void authenticatedRequest('deletePayment', { paymentId: p.id });
      });
    }

    // Cascade: delete all electricity bills belonging to this tenant
    const tenantBills = electricityBills.filter(b => b.tenantId === id);
    if (tenantBills.length > 0) {
      setElectricityBills(prev => prev.filter(b => b.tenantId !== id));
      tenantBills.forEach(b => {
        void authenticatedRequest('deleteElectricity', { electricityId: b.id });
      });
    }

    setTenants(prev => prev.filter(t => t.id !== id));

    // Persist tenant deletion to backend
    void authenticatedRequest('deleteTenant', { tenantId: id });

    markChanged();
  };

  // Payment operations
  const addPayment = (payment: Omit<Payment, 'id'>) => {
    const id = generateId();
    setPayments(prev => [...prev, { ...payment, id }]);
    markChanged();

    // Persist immediately so payments (advance included) never vanish on reload.
    void authenticatedRequest('addPayment', {
      payment: {
        id,
        tenantId: payment.tenantId,
        roomId: payment.roomId,
        type: payment.type,
        amount: payment.amount,
        paidAmount: payment.paidAmount,
        dueAmount: payment.dueAmount,
        date: formatDateOnly(payment.date),
        month: formatMonthOnly(payment.month),
        status: payment.status,
        notes: payment.notes || '',
      },
    });
  };

  const updatePayment = (id: string, paymentData: Partial<Payment>) => {
    setPayments(prev => {
      const updated = prev.map(payment => payment.id === id ? { ...payment, ...paymentData } : payment);

      // Send backend request using the freshly merged value (avoids stale closure)
      const merged = updated.find(p => p.id === id);
      if (merged) {
        void authenticatedRequest('updatePayment', {
          paymentId: id,
          payment: {
            id,
            tenantId: merged.tenantId,
            roomId: merged.roomId,
            type: merged.type,
            amount: merged.amount,
            paidAmount: merged.paidAmount,
            dueAmount: merged.dueAmount,
            date: formatDateOnly(merged.date),
            month: formatMonthOnly(merged.month),
            status: merged.status,
            notes: merged.notes || '',
          },
        });
      }

      return updated;
    });
    markChanged();
  };

  const deletePayment = (id: string) => {
    setPayments(prev => prev.filter(payment => payment.id !== id));
    markChanged();

    void authenticatedRequest('deletePayment', { paymentId: id });
  };

  // Adjust payment from tenant's advance deposit
  const adjustFromAdvance = async (paymentId: string, amount: number): Promise<boolean> => {
    const payment = payments.find(p => p.id === paymentId);
    if (!payment) return false;

    const tenant = tenants.find(t => t.id === payment.tenantId);
    if (!tenant) return false;

    // Validate amount doesn't exceed available advance
    if (amount > (tenant.advanceDeposit || 0)) return false;
    if (amount > payment.dueAmount) return false;
    if (amount <= 0) return false;

    // Calculate new payment values
    const newPaidAmount = payment.paidAmount + amount;
    const newDueAmount = payment.amount - newPaidAmount;
    const newStatus = newDueAmount <= 0 ? 'paid' : 'partial';
    const existingNotes = payment.notes || '';
    const adjustmentNote = `৳${amount.toLocaleString()} adjusted from advance`;
    const newNotes = existingNotes ? `${existingNotes}; ${adjustmentNote}` : adjustmentNote;

    // Update payment
    updatePayment(paymentId, {
      paidAmount: newPaidAmount,
      dueAmount: Math.max(0, newDueAmount),
      status: newStatus as Payment['status'],
      notes: newNotes,
      date: new Date().toISOString().split('T')[0],
    });

    // Update tenant's advance deposit
    const newAdvanceDeposit = (tenant.advanceDeposit || 0) - amount;
    await updateTenant(tenant.id, {
      advanceDeposit: newAdvanceDeposit,
    });

    return true;
  };

  // Electricity bill operations
  const addElectricityBill = (bill: Omit<ElectricityBill, 'id'>) => {
    const id = generateId();
    setElectricityBills(prev => [...prev, { ...bill, id }]);
    markChanged();

    void authenticatedRequest('addElectricity', {
      electricity: {
        id,
        tenantId: bill.tenantId,
        roomId: bill.roomId,
        month: formatMonthOnly(bill.month),
        previousReading: bill.previousReading,
        currentReading: bill.currentReading,
        unitsConsumed: bill.unitsConsumed,
        ratePerUnit: bill.ratePerUnit,
        totalAmount: bill.totalAmount,
        status: bill.status,
        dueDate: formatDateOnly(bill.dueDate),
      },
    });
  };

  const updateElectricityBill = (id: string, billData: Partial<ElectricityBill>) => {
    setElectricityBills(prev => {
      const updated = prev.map(bill => bill.id === id ? { ...bill, ...billData } : bill);

      const merged = updated.find(b => b.id === id);
      if (merged) {
        void authenticatedRequest('updateElectricity', {
          electricityId: id,
          electricity: {
            id,
            tenantId: merged.tenantId,
            roomId: merged.roomId,
            month: formatMonthOnly(merged.month),
            previousReading: merged.previousReading,
            currentReading: merged.currentReading,
            unitsConsumed: merged.unitsConsumed,
            ratePerUnit: merged.ratePerUnit,
            totalAmount: merged.totalAmount,
            status: merged.status,
            dueDate: formatDateOnly(merged.dueDate),
          },
        });
      }

      return updated;
    });
    markChanged();
  };

  const deleteElectricityBill = (id: string) => {
    setElectricityBills(prev => prev.filter(bill => bill.id !== id));
    markChanged();

    void authenticatedRequest('deleteElectricity', { electricityId: id });
  };

  // Generate monthly rent for all active tenants based on move-in date
  // IMPORTANT: Rent for a month is only generated AFTER that month has fully passed
  // e.g., Dec 2025 rent generates when Jan 2026 arrives; Jan 2026 rent generates when Feb 2026 arrives
  const generateMonthlyRent = useCallback((month?: string): { generated: number; alreadyExists: number; skippedBeforeMoveIn: number; skippedCurrentMonth: number } => {
    const now = new Date();
    const currentMonth = now.toISOString().substring(0, 7); // Current month in YYYY-MM format
    const targetMonth = month || currentMonth;
    let generated = 0;
    let alreadyExists = 0;
    let skippedBeforeMoveIn = 0;
    let skippedCurrentMonth = 0;

    // If target month is the current month or future, skip generation
    // because the month hasn't ended yet
    if (targetMonth >= currentMonth) {
      return { generated: 0, alreadyExists: 0, skippedBeforeMoveIn: 0, skippedCurrentMonth: 1 };
    }

    const activeTenants = tenants.filter(t => t.isActive && t.roomId);
    const newPayments: Payment[] = [];

    for (const tenant of activeTenants) {
      const room = rooms.find(r => r.id === tenant.roomId);
      if (!room) continue;

      // Check if target month is before tenant's move-in date
      // Parse moveInDate - handle various formats (YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY, etc.)
      let moveInMonth: string | null = null;
      if (tenant.moveInDate) {
        const dateStr = tenant.moveInDate.trim();
        let parsedDate: Date | null = null;
        
        // Try ISO format first (YYYY-MM-DD)
        if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
          parsedDate = new Date(dateStr);
        }
        // Try DD/MM/YYYY or D/M/YYYY format (common in South Asia)
        else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
          const parts = dateStr.split('/');
          const day = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10);
          const year = parseInt(parts[2], 10);
          parsedDate = new Date(year, month - 1, day);
        }
        // Try MM/DD/YYYY format as fallback
        else {
          parsedDate = new Date(dateStr);
        }
        
        if (parsedDate && !isNaN(parsedDate.getTime())) {
          const year = parsedDate.getFullYear();
          const monthNum = String(parsedDate.getMonth() + 1).padStart(2, '0');
          moveInMonth = `${year}-${monthNum}`;
        }
      }
      
      if (moveInMonth && targetMonth < moveInMonth) {
        // Skip - target month is before tenant moved in
        skippedBeforeMoveIn++;
        continue;
      }

      // Check if rent already exists for this tenant and month (any status)
      const existingRent = payments.find(
        p => p.tenantId === tenant.id && p.month === targetMonth && p.type === 'rent'
      );

      if (existingRent) {
        alreadyExists++;
        continue;
      }

      newPayments.push({
        id: `${generateId()}-${tenant.id}`,
        tenantId: tenant.id,
        roomId: room.id,
        type: 'rent',
        amount: room.monthlyRent,
        paidAmount: 0,
        dueAmount: room.monthlyRent,
        date: new Date().toISOString().split('T')[0],
        month: targetMonth,
        status: 'pending',
        notes: 'Auto-generated monthly rent',
      });
      generated++;
    }

    if (newPayments.length > 0) {
      setPayments(prev => [...prev, ...newPayments]);
      markChanged();
    }

    return { generated, alreadyExists, skippedBeforeMoveIn, skippedCurrentMonth };
  }, [tenants, rooms, payments]);

  // Manual sync function
  const syncWithSheets = async () => {
    await syncToBackend();
  };

  // Refresh data from backend
  const refreshData = async () => {
    await loadData();
  };

  // Logout function
  const logout = () => {
    clearSession();
  };

  return (
    <AppContext.Provider value={{
      rooms,
      tenants,
      payments,
      electricityBills,
      userRole,
      currentTenantId,
      currentTenantName,
      isLoading,
      isAuthenticated,
      setUserRole,
      setCurrentTenantId,
      addRoom,
      updateRoom,
      deleteRoom,
      addTenant,
      updateTenant,
      deleteTenant,
      addPayment,
      updatePayment,
      deletePayment,
      adjustFromAdvance,
      addElectricityBill,
      updateElectricityBill,
      deleteElectricityBill,
      generateMonthlyRent,
      syncWithSheets,
      refreshData,
      logout,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
