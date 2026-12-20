/**
 * Backend Data Validation
 * Validates and sanitizes data received from the Google Apps Script backend
 * with clear error messages for debugging data format issues.
 */

import { z } from 'zod';

// =============================================================================
// Backend Response Schemas
// =============================================================================

export const backendRoomSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  roomNumber: z.string().optional(),
  name: z.string().optional(),
  floor: z.union([z.string(), z.number()]).transform(String).optional(),
  rentAmount: z.number().optional(),
  monthlyRent: z.number().optional(),
  status: z.string().optional(),
  tenantId: z.union([z.string(), z.number()]).transform(String).optional().nullable(),
}).passthrough();

export const backendTenantSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().optional().default(''),
  email: z.string().optional().default(''),
  phone: z.union([z.string(), z.number()]).transform(String).optional().default(''),
  roomId: z.union([z.string(), z.number()]).transform(String).optional().nullable(),
  moveInDate: z.string().optional(),
  advanceDeposit: z.union([z.string(), z.number()]).transform(v => Number(v) || 0).optional(),
  depositAmount: z.union([z.string(), z.number()]).transform(v => Number(v) || 0).optional(),
  status: z.string().optional(),
  isActive: z.boolean().optional(),
  password: z.string().optional(),
}).passthrough();

export const backendPaymentSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  tenantId: z.union([z.string(), z.number()]).transform(String).optional(),
  roomId: z.union([z.string(), z.number()]).transform(String).optional(),
  type: z.string().optional(),
  amount: z.union([z.string(), z.number()]).transform(v => Number(v) || 0).optional(),
  date: z.string().optional(),
  month: z.string().optional(),
  status: z.string().optional(),
  notes: z.string().optional(),
}).passthrough();

export const backendElectricityBillSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  roomId: z.union([z.string(), z.number()]).transform(String).optional(),
  tenantId: z.union([z.string(), z.number()]).transform(String).optional(),
  month: z.string().optional(),
  previousReading: z.union([z.string(), z.number()]).transform(v => Number(v) || 0).optional(),
  currentReading: z.union([z.string(), z.number()]).transform(v => Number(v) || 0).optional(),
  ratePerUnit: z.union([z.string(), z.number()]).transform(v => Number(v) || 0).optional(),
  dueDate: z.string().optional(),
  status: z.string().optional(),
}).passthrough();

export const backendDataResponseSchema = z.object({
  rooms: z.array(backendRoomSchema).optional().default([]),
  tenants: z.array(backendTenantSchema).optional().default([]),
  payments: z.array(backendPaymentSchema).optional().default([]),
  electricityBills: z.array(backendElectricityBillSchema).optional().default([]),
}).passthrough();

// =============================================================================
// Validation Result Types
// =============================================================================

export interface ValidationWarning {
  entity: 'room' | 'tenant' | 'payment' | 'electricityBill';
  id: string;
  field: string;
  message: string;
  receivedValue: unknown;
}

export interface ValidationResult<T> {
  data: T;
  warnings: ValidationWarning[];
  hasErrors: boolean;
}

// =============================================================================
// Validation Functions
// =============================================================================

/**
 * Validates backend data response and collects warnings for data issues
 */
export function validateBackendData(rawData: unknown): ValidationResult<z.infer<typeof backendDataResponseSchema>> {
  const warnings: ValidationWarning[] = [];
  
  // First, ensure we have an object
  if (!rawData || typeof rawData !== 'object') {
    return {
      data: { rooms: [], tenants: [], payments: [], electricityBills: [] },
      warnings: [{
        entity: 'room',
        id: 'N/A',
        field: 'response',
        message: 'Backend returned invalid data format (expected object)',
        receivedValue: typeof rawData,
      }],
      hasErrors: true,
    };
  }

  const data = rawData as Record<string, unknown>;

  // Validate rooms
  const rooms = validateArray(data.rooms, backendRoomSchema, 'room', warnings);
  
  // Validate tenants with additional roomId checks
  const tenants = validateArray(data.tenants, backendTenantSchema, 'tenant', warnings);
  
  // Check for invalid roomId references in tenants
  const roomIds = new Set(rooms.map(r => String(r.id)));
  tenants.forEach(tenant => {
    if (tenant.roomId) {
      const roomIdStr = String(tenant.roomId);
      // Check if roomId looks like an email (common data entry error)
      if (roomIdStr.includes('@')) {
        warnings.push({
          entity: 'tenant',
          id: String(tenant.id),
          field: 'roomId',
          message: `Tenant "${tenant.name}" has email in roomId field instead of room ID`,
          receivedValue: roomIdStr,
        });
      } else if (!roomIds.has(roomIdStr) && roomIdStr !== '') {
        warnings.push({
          entity: 'tenant',
          id: String(tenant.id),
          field: 'roomId',
          message: `Tenant "${tenant.name}" references non-existent room ID: ${roomIdStr}`,
          receivedValue: roomIdStr,
        });
      }
    }
  });

  // Validate payments
  const payments = validateArray(data.payments, backendPaymentSchema, 'payment', warnings);

  // Validate electricity bills
  const electricityBills = validateArray(data.electricityBills, backendElectricityBillSchema, 'electricityBill', warnings);

  return {
    data: { rooms, tenants, payments, electricityBills },
    warnings,
    hasErrors: warnings.some(w => w.message.includes('invalid') || w.message.includes('Invalid')),
  };
}

/**
 * Validates an array of items against a schema
 */
function validateArray<T extends z.ZodTypeAny>(
  items: unknown,
  schema: T,
  entityType: ValidationWarning['entity'],
  warnings: ValidationWarning[]
): z.infer<T>[] {
  if (!Array.isArray(items)) {
    if (items !== undefined && items !== null) {
      warnings.push({
        entity: entityType,
        id: 'N/A',
        field: 'array',
        message: `Expected array for ${entityType}s, got ${typeof items}`,
        receivedValue: typeof items,
      });
    }
    return [];
  }

  const validItems: z.infer<T>[] = [];

  items.forEach((item, index) => {
    const result = schema.safeParse(item);
    if (result.success) {
      validItems.push(result.data);
    } else {
      const itemId = (item as Record<string, unknown>)?.id ?? `index-${index}`;
      result.error.errors.forEach(err => {
        warnings.push({
          entity: entityType,
          id: String(itemId),
          field: err.path.join('.'),
          message: `Invalid ${entityType} data: ${err.message}`,
          receivedValue: (item as Record<string, unknown>)?.[err.path[0] as string],
        });
      });
      // Still try to include the item with defaults
      try {
        validItems.push(schema.parse({ ...item, id: itemId }));
      } catch {
        // Skip completely invalid items
      }
    }
  });

  return validItems;
}

/**
 * Formats validation warnings into user-friendly messages
 */
export function formatValidationWarnings(warnings: ValidationWarning[]): string[] {
  const grouped: Record<string, ValidationWarning[]> = {};
  
  warnings.forEach(w => {
    const key = `${w.entity}-${w.field}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(w);
  });

  return Object.entries(grouped).map(([, items]) => {
    if (items.length === 1) {
      const w = items[0];
      return `${capitalize(w.entity)} "${w.id}": ${w.message}`;
    }
    return `${items.length} ${items[0].entity}s have ${items[0].field} issues`;
  });
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Console log validation warnings in a formatted way
 */
export function logValidationWarnings(warnings: ValidationWarning[]): void {
  if (warnings.length === 0) return;

  console.group('⚠️ Backend Data Validation Warnings');
  warnings.forEach(w => {
    console.warn(`[${w.entity.toUpperCase()}] ${w.id}: ${w.field} - ${w.message}`, {
      receivedValue: w.receivedValue,
    });
  });
  console.groupEnd();
}
