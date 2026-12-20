import { useEffect, useCallback } from 'react';
import { Payment, ElectricityBill, Tenant } from '@/types';
import { toast } from 'sonner';

interface UsePaymentRemindersProps {
  payments: Payment[];
  electricityBills: ElectricityBill[];
  tenants: Tenant[];
  updatePayment: (id: string, data: Partial<Payment>) => void;
  updateElectricityBill: (id: string, data: Partial<ElectricityBill>) => void;
  userRole: 'owner' | 'tenant' | null;
}

export const usePaymentReminders = ({
  payments,
  electricityBills,
  tenants,
  updatePayment,
  updateElectricityBill,
  userRole,
}: UsePaymentRemindersProps) => {
  
  // Rent due date: 10th of each month
  const RENT_DUE_DAY = 10;

  // Check and mark overdue payments
  const checkOverduePayments = useCallback(() => {
    if (userRole !== 'owner') return;
    
    const today = new Date();
    const currentMonth = today.toISOString().slice(0, 7);
    const currentDay = today.getDate();
    let overdueCount = 0;
    
    // Check rent payments
    // Overdue if:
    // 1. Payment is for a past month and still pending/partial
    // 2. Payment is for current month AND 10th day has passed
    payments.forEach((payment) => {
      if (payment.type === 'rent' && (payment.status === 'pending' || payment.status === 'partial')) {
        // Past month's payment = always overdue
        if (payment.month < currentMonth) {
          updatePayment(payment.id, { status: 'overdue' });
          overdueCount++;
        }
        // Current month's payment + 10th has passed = overdue
        else if (payment.month === currentMonth && currentDay > RENT_DUE_DAY) {
          updatePayment(payment.id, { status: 'overdue' });
          overdueCount++;
        }
      }
      // Non-rent payments (advance, etc.) - keep original logic
      else if (payment.type !== 'rent' && (payment.status === 'pending' || payment.status === 'partial')) {
        if (payment.month < currentMonth) {
          updatePayment(payment.id, { status: 'overdue' });
          overdueCount++;
        }
      }
    });
    
    // Check electricity bills - overdue if due date has passed
    electricityBills.forEach((bill) => {
      if (bill.status === 'pending') {
        const dueDate = new Date(bill.dueDate);
        if (dueDate < today) {
          updateElectricityBill(bill.id, { status: 'overdue' });
          overdueCount++;
        }
      }
    });
    
    return overdueCount;
  }, [payments, electricityBills, updatePayment, updateElectricityBill, userRole]);

  // Get overdue summary for notifications
  const getOverdueSummary = useCallback(() => {
    const overduePayments = payments.filter(p => p.status === 'overdue');
    const overdueBills = electricityBills.filter(b => b.status === 'overdue');
    
    const summary: {
      tenantId: string;
      tenantName: string;
      overdueRent: number;
      overdueElectricity: number;
      totalOverdue: number;
    }[] = [];
    
    tenants.forEach((tenant) => {
      const tenantOverduePayments = overduePayments.filter(p => p.tenantId === tenant.id);
      const tenantOverdueBills = overdueBills.filter(b => b.tenantId === tenant.id);
      
      const overdueRent = tenantOverduePayments.reduce((sum, p) => sum + p.dueAmount, 0);
      const overdueElectricity = tenantOverdueBills.reduce((sum, b) => sum + b.totalAmount, 0);
      
      if (overdueRent > 0 || overdueElectricity > 0) {
        summary.push({
          tenantId: tenant.id,
          tenantName: tenant.name,
          overdueRent,
          overdueElectricity,
          totalOverdue: overdueRent + overdueElectricity,
        });
      }
    });
    
    return summary;
  }, [payments, electricityBills, tenants]);

  // Show reminder notification
  const showReminders = useCallback(() => {
    const summary = getOverdueSummary();
    
    if (summary.length > 0) {
      const totalOverdue = summary.reduce((sum, s) => sum + s.totalOverdue, 0);
      toast.warning(`Payment Reminder: ${summary.length} tenant(s) have overdue payments totaling ৳${totalOverdue.toLocaleString()}`, {
        duration: 8000,
        action: {
          label: 'View Details',
          onClick: () => {
            // Navigate to payments page
            window.location.href = '/payments';
          },
        },
      });
    }
  }, [getOverdueSummary]);

  // Run overdue check when component mounts and data changes
  useEffect(() => {
    if (userRole === 'owner' && payments.length > 0) {
      const overdueCount = checkOverduePayments();
      
      // Show reminder after a small delay to allow UI to settle
      if (overdueCount && overdueCount > 0) {
        setTimeout(() => {
          showReminders();
        }, 2000);
      }
    }
  }, [userRole]); // Only run on role change, not on every payment update

  return {
    checkOverduePayments,
    getOverdueSummary,
    showReminders,
  };
};
