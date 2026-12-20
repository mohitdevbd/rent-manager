/**
 * Input Validation Schemas
 * All user inputs must be validated both client-side and server-side
 * to prevent injection attacks and data corruption.
 */

import { z } from 'zod';

// =============================================================================
// Room Validation
// =============================================================================
export const roomSchema = z.object({
  name: z.string().trim().min(1, 'Room name is required').max(100, 'Room name too long'),
  floor: z.string().trim().min(1, 'Floor is required').max(50, 'Floor name too long'),
  monthlyRent: z.number().positive('Rent must be positive').finite().max(10000000, 'Rent amount too high'),
});

export type RoomInput = z.infer<typeof roomSchema>;

// =============================================================================
// Tenant Validation
// =============================================================================
export const tenantSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().trim().email('Invalid email address').max(255, 'Email too long'),
  phone: z.string().trim().min(10, 'Phone number too short').max(15, 'Phone number too long')
    .regex(/^[0-9+\-\s()]+$/, 'Invalid phone number format'),
  roomId: z.string().optional(),
  moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  advanceDeposit: z.number().nonnegative('Advance cannot be negative').finite().max(10000000, 'Amount too high'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128, 'Password too long').optional(),
});

export type TenantInput = z.infer<typeof tenantSchema>;

// =============================================================================
// Payment Validation
// =============================================================================
export const paymentSchema = z.object({
  tenantId: z.string().min(1, 'Tenant is required'),
  roomId: z.string().min(1, 'Room is required'),
  type: z.enum(['rent', 'electricity', 'advance', 'other']),
  amount: z.number().positive('Amount must be positive').finite().max(10000000, 'Amount too high'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Invalid month format'),
  status: z.enum(['paid', 'pending', 'overdue']),
  notes: z.string().max(500, 'Notes too long').optional(),
});

export type PaymentInput = z.infer<typeof paymentSchema>;

// =============================================================================
// Electricity Bill Validation
// =============================================================================
export const electricityBillSchema = z.object({
  roomId: z.string().min(1, 'Room is required'),
  tenantId: z.string().min(1, 'Tenant is required'),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Invalid month format'),
  previousReading: z.number().nonnegative('Reading cannot be negative').finite(),
  currentReading: z.number().nonnegative('Reading cannot be negative').finite(),
  ratePerUnit: z.number().positive('Rate must be positive').finite().max(1000, 'Rate too high'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
}).refine(data => data.currentReading >= data.previousReading, {
  message: 'Current reading must be greater than or equal to previous reading',
  path: ['currentReading'],
});

export type ElectricityBillInput = z.infer<typeof electricityBillSchema>;

// =============================================================================
// Login Validation
// =============================================================================
export const ownerLoginSchema = z.object({
  password: z.string().min(1, 'Password is required').max(128, 'Password too long'),
});

export const tenantLoginSchema = z.object({
  phone: z.string().trim().min(10, 'Phone number too short').max(15, 'Phone number too long')
    .regex(/^[0-9+\-\s()]+$/, 'Invalid phone number format'),
  password: z.string().min(1, 'Password is required').max(128, 'Password too long'),
});

// =============================================================================
// Helper function to safely parse numbers
// =============================================================================
export function safeParseNumber(value: string | number): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0;
    return value;
  }
  const parsed = parseFloat(value);
  if (!Number.isFinite(parsed)) return 0;
  return parsed;
}

// =============================================================================
// Validation helper with error messages
// =============================================================================
export function validateWithErrors<T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; errors: string[] } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return {
    success: false,
    errors: result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`),
  };
}
