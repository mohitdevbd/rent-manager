export interface Room {
  id: string;
  name: string;
  floor: string;
  monthlyRent: number;
  status: 'available' | 'occupied';
  tenantId?: string;
}

export interface Tenant {
  id: string;
  name: string;
  email: string;
  phone: string;
  roomId?: string;
  moveInDate: string;
  advanceDeposit: number;
  isActive: boolean;
  password?: string;
}

export interface Payment {
  id: string;
  tenantId: string;
  roomId: string;
  type: 'rent' | 'electricity' | 'advance' | 'advance_adjustment' | 'other';
  amount: number; // Total expected amount (e.g., full rent)
  paidAmount: number; // Amount actually paid so far
  dueAmount: number; // Remaining due amount (amount - paidAmount)
  date: string;
  month: string;
  status: 'paid' | 'partial' | 'pending' | 'overdue';
  notes?: string;
}

export interface ElectricityBill {
  id: string;
  roomId: string;
  tenantId: string;
  month: string;
  previousReading: number;
  currentReading: number;
  unitsConsumed: number;
  ratePerUnit: number;
  totalAmount: number;
  status: 'paid' | 'pending' | 'overdue';
  dueDate: string;
}

export interface DashboardStats {
  totalRooms: number;
  occupiedRooms: number;
  totalTenants: number;
  monthlyRevenue: number;
  pendingPayments: number;
  overdueAmount: number;
}
