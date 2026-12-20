import { useState, useMemo } from 'react';
import { Plus, Check, Clock, AlertTriangle, Download, CalendarPlus, Banknote, TrendingUp, ArrowUpRight, Pencil, Trash2, Wallet, Trash } from 'lucide-react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/hooks/use-toast';
import { Payment } from '@/types';
import { generatePaymentReceipt } from '@/utils/generateReceipt';
import { formatMonthDisplay } from '@/lib/dateUtils';

// Helper to parse move-in date to YYYY-MM format
const parseMoveInMonth = (moveInDate?: string): string | null => {
  if (!moveInDate) return null;
  const dateStr = moveInDate.trim();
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
    return `${year}-${monthNum}`;
  }
  return null;
};

const Payments = () => {
  const { rooms, tenants, payments, addPayment, updatePayment, deletePayment, generateMonthlyRent, adjustFromAdvance } = useApp();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [generateMonth, setGenerateMonth] = useState(new Date().toISOString().substring(0, 7));
  const [formData, setFormData] = useState({
    tenantId: '',
    type: 'rent' as Payment['type'],
    amount: '',
    date: new Date().toISOString().split('T')[0],
    month: new Date().toISOString().substring(0, 7),
    status: 'paid' as Payment['status'],
    notes: '',
  });

  const activeTenants = tenants.filter(t => t.isActive && t.roomId);

  // Find payments that were incorrectly generated before tenant's move-in date
  const invalidPayments = useMemo(() => {
    const invalid = payments.filter(payment => {
      const tenant = tenants.find(t => t.id === payment.tenantId);
      if (!tenant?.moveInDate) return false;
      
      const moveInMonth = parseMoveInMonth(tenant.moveInDate);
      if (!moveInMonth) return false;
      
      // Payment month is before move-in month
      return payment.month < moveInMonth && payment.type === 'rent';
    });
    
    // Debug: log tenant move-in dates
    if (tenants.length > 0) {
      console.log('=== Tenant Move-in Date Debug ===');
      tenants.forEach(t => {
        const parsed = parseMoveInMonth(t.moveInDate);
        console.log(`${t.name}: raw="${t.moveInDate}" → parsed="${parsed}"`);
      });
      console.log(`Invalid payments found: ${invalid.length}`);
      invalid.forEach(p => {
        const tenant = tenants.find(t => t.id === p.tenantId);
        console.log(`  - ${tenant?.name}: payment ${p.month} < moveIn ${parseMoveInMonth(tenant?.moveInDate)}`);
      });
    }
    
    return invalid;
  }, [payments, tenants]);

  const handleCleanupInvalidPayments = () => {
    const count = invalidPayments.length;
    invalidPayments.forEach(payment => {
      deletePayment(payment.id);
    });
    toast({ 
      title: `Cleaned up ${count} invalid payment${count !== 1 ? 's' : ''}`,
      description: "Payments generated before tenant move-in dates have been removed."
    });
  };

  // Orphan payments = tenantId no longer matches any existing tenant (shows as "Unknown")
  const orphanPayments = useMemo(() => {
    return payments.filter(payment => !tenants.find(t => t.id === payment.tenantId));
  }, [payments, tenants]);

  const handleCleanupOrphanPayments = () => {
    const count = orphanPayments.length;
    orphanPayments.forEach(payment => {
      deletePayment(payment.id);
    });
    toast({
      title: `Removed ${count} unknown payment${count !== 1 ? 's' : ''}`,
      description: "Payments without a matching tenant have been deleted."
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingPayment) {
      updatePayment(editingPayment.id, {
        tenantId: formData.tenantId,
        type: formData.type,
        amount: Number(formData.amount),
        date: formData.date,
        month: formData.month,
        status: formData.status,
        notes: formData.notes || undefined,
      });
      toast({ title: "Payment updated successfully" });
    } else {
      const tenant = tenants.find(t => t.id === formData.tenantId);
      if (!tenant?.roomId) return;

      const amount = Number(formData.amount);
      const paidAmount = formData.status === 'paid' ? amount : 0;
      
      addPayment({
        tenantId: formData.tenantId,
        roomId: tenant.roomId,
        type: formData.type,
        amount,
        paidAmount,
        dueAmount: amount - paidAmount,
        date: formData.date,
        month: formData.month,
        status: formData.status,
        notes: formData.notes || undefined,
      });
      toast({ title: "Payment recorded successfully" });
    }
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      tenantId: '',
      type: 'rent',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      month: new Date().toISOString().substring(0, 7),
      status: 'paid',
      notes: '',
    });
    setEditingPayment(null);
    setIsOpen(false);
  };

  const handleEdit = (payment: Payment) => {
    setEditingPayment(payment);
    setFormData({
      tenantId: payment.tenantId,
      type: payment.type,
      amount: payment.amount.toString(),
      date: payment.date,
      month: payment.month,
      status: payment.status,
      notes: payment.notes || '',
    });
    setIsOpen(true);
  };

  const handleDelete = (payment: Payment) => {
    deletePayment(payment.id);
    toast({ title: "Payment deleted successfully" });
  };

  const markAsPaid = (payment: Payment) => {
    updatePayment(payment.id, { 
      status: 'paid', 
      paidAmount: payment.amount,
      dueAmount: 0,
      date: new Date().toISOString().split('T')[0] 
    });
    toast({ title: "Payment marked as paid" });
  };

  // Add partial payment
  const [partialPaymentDialog, setPartialPaymentDialog] = useState<{ open: boolean; payment: Payment | null }>({ open: false, payment: null });
  const [partialAmount, setPartialAmount] = useState('');
  const [partialDate, setPartialDate] = useState(new Date().toISOString().split('T')[0]);

  // Auto-allocate (Quick Pay) dialog
  const [quickPayDialog, setQuickPayDialog] = useState(false);
  const [quickPayTenantId, setQuickPayTenantId] = useState('');
  const [quickPayAmount, setQuickPayAmount] = useState('');
  const [quickPayDate, setQuickPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [quickPayPreview, setQuickPayPreview] = useState<{ month: string; allocated: number; newStatus: string }[]>([]);

  const quickPayPattern = /\[QP:(\d{4}-\d{2}-\d{2}):(\d+):(\d+)\]/g;

  const getQuickPayAllocatedTotal = (notes?: string): number => {
    if (!notes) return 0;

    let total = 0;
    const regex = new RegExp(quickPayPattern.source, 'g');
    let match: RegExpExecArray | null;

    while ((match = regex.exec(notes)) !== null) {
      total += Number(match[3]) || 0;
    }

    return total;
  };

  const getEffectivePaidAmount = (payment: Payment): number => {
    const paidFromField = Number(payment.paidAmount) || 0;
    const paidFromQuickPayNotes = getQuickPayAllocatedTotal(payment.notes);
    return Math.min(payment.amount, Math.max(paidFromField, paidFromQuickPayNotes));
  };

  const getEffectiveDueAmount = (payment: Payment): number => {
    return Math.max(0, payment.amount - getEffectivePaidAmount(payment));
  };

  // Compute allocation preview whenever inputs change
  const computeQuickPayPreview = (tenantId: string, totalAmount: number) => {
    if (!tenantId || totalAmount <= 0) {
      setQuickPayPreview([]);
      return;
    }

    const allocatableRents = payments
      .filter(p => p.tenantId === tenantId && p.type === 'rent')
      .map(p => ({
        ...p,
        effectivePaid: getEffectivePaidAmount(p),
        dueToAllocate: getEffectiveDueAmount(p),
      }))
      .filter(p => p.dueToAllocate > 0)
      .sort((a, b) => a.month.localeCompare(b.month));

    let remaining = totalAmount;
    const preview: { month: string; allocated: number; newStatus: string }[] = [];

    for (const p of allocatableRents) {
      if (remaining <= 0) break;

      const allocated = Math.min(remaining, p.dueToAllocate);
      if (allocated <= 0) continue;

      remaining -= allocated;
      const newPaid = p.effectivePaid + allocated;
      const newDue = p.amount - newPaid;

      preview.push({
        month: p.month,
        allocated,
        newStatus: newDue <= 0 ? 'paid' : 'partial',
      });
    }

    setQuickPayPreview(preview);
  };

  const handleQuickPay = () => {
    const totalAmount = Number(quickPayAmount) || 0;
    if (!quickPayTenantId || totalAmount <= 0) {
      toast({ title: "Tenant ও amount দিন", variant: "destructive" });
      return;
    }

    const allocatableRents = payments
      .filter(p => p.tenantId === quickPayTenantId && p.type === 'rent')
      .map(p => ({
        payment: p,
        effectivePaid: getEffectivePaidAmount(p),
        dueToAllocate: getEffectiveDueAmount(p),
      }))
      .filter(p => p.dueToAllocate > 0)
      .sort((a, b) => a.payment.month.localeCompare(b.payment.month));

    if (allocatableRents.length === 0) {
      toast({ title: "এই tenant এর কোনো unpaid rent নেই", variant: "destructive" });
      return;
    }

    let remaining = totalAmount;
    let allocatedMonths = 0;
    let totalAllocated = 0;
    const normalizedTotalAmount = Math.round(totalAmount);

    for (const row of allocatableRents) {
      if (remaining <= 0) break;

      const p = row.payment;
      const allocated = Math.min(remaining, row.dueToAllocate);
      if (allocated <= 0) continue;

      remaining -= allocated;
      totalAllocated += allocated;

      const newPaidAmount = row.effectivePaid + allocated;
      const newDueAmount = Math.max(0, p.amount - newPaidAmount);
      const newStatus = newDueAmount <= 0 ? 'paid' : 'partial';

      // Build notes with Quick Pay details for tracking
      const existingNotes = p.notes || '';
      const qpNote = `[QP:${quickPayDate}:${normalizedTotalAmount}:${Math.round(allocated)}]`;
      const updatedNotes = existingNotes ? `${existingNotes} ${qpNote}` : qpNote;

      updatePayment(p.id, {
        paidAmount: newPaidAmount,
        dueAmount: newDueAmount,
        status: newStatus,
        date: quickPayDate,
        notes: updatedNotes,
      });
      allocatedMonths++;
    }

    const tenant = tenants.find(t => t.id === quickPayTenantId);
    toast({
      title: "Payment allocated successfully",
      description: `৳${totalAllocated.toLocaleString()} allocated across ${allocatedMonths} month(s) for ${tenant?.name}${remaining > 0 ? `. ৳${remaining.toLocaleString()} extra (no more unpaid months).` : '.'}`,
    });

    setQuickPayDialog(false);
    setQuickPayTenantId('');
    setQuickPayAmount('');
    setQuickPayDate(new Date().toISOString().split('T')[0]);
    setQuickPayPreview([]);
  };

  // Adjust from advance dialog
  const [advanceAdjustDialog, setAdvanceAdjustDialog] = useState<{ open: boolean; payment: Payment | null }>({ open: false, payment: null });
  const [advanceAdjustAmount, setAdvanceAdjustAmount] = useState('');

  const handlePartialPayment = () => {
    if (!partialPaymentDialog.payment) return;
    const payment = partialPaymentDialog.payment;
    const addedAmount = Number(partialAmount) || 0;
    
    if (addedAmount <= 0) {
      toast({ title: "Invalid amount", variant: "destructive" });
      return;
    }

    const newPaidAmount = payment.paidAmount + addedAmount;
    const newDueAmount = payment.amount - newPaidAmount;
    const newStatus = newDueAmount <= 0 ? 'paid' : 'partial';

    updatePayment(payment.id, {
      paidAmount: newPaidAmount,
      dueAmount: Math.max(0, newDueAmount),
      status: newStatus,
      date: partialDate,
    });

    toast({ 
      title: newStatus === 'paid' ? "Payment completed" : "Partial payment recorded",
      description: newStatus === 'paid' 
        ? `Full payment of ৳${payment.amount.toLocaleString()} received.`
        : `৳${addedAmount.toLocaleString()} paid. Remaining: ৳${Math.max(0, newDueAmount).toLocaleString()}`
    });

    setPartialPaymentDialog({ open: false, payment: null });
    setPartialAmount('');
    setPartialDate(new Date().toISOString().split('T')[0]);
  };

  const handleAdvanceAdjustment = async () => {
    if (!advanceAdjustDialog.payment) return;
    const payment = advanceAdjustDialog.payment;
    const amount = Number(advanceAdjustAmount) || 0;
    const tenant = tenants.find(t => t.id === payment.tenantId);
    
    if (amount <= 0) {
      toast({ title: "Invalid amount", variant: "destructive" });
      return;
    }

    if (!tenant || amount > (tenant.advanceDeposit || 0)) {
      toast({ title: "Amount exceeds available advance", variant: "destructive" });
      return;
    }

    if (amount > payment.dueAmount) {
      toast({ title: "Amount exceeds due amount", variant: "destructive" });
      return;
    }

    const success = await adjustFromAdvance(payment.id, amount);
    
    if (success) {
      const newDue = payment.dueAmount - amount;
      toast({ 
        title: newDue <= 0 ? "Payment completed from advance" : "Advance adjusted",
        description: `৳${amount.toLocaleString()} deducted from ${tenant.name}'s advance. New advance balance: ৳${((tenant.advanceDeposit || 0) - amount).toLocaleString()}`
      });
    } else {
      toast({ title: "Failed to adjust from advance", variant: "destructive" });
    }

    setAdvanceAdjustDialog({ open: false, payment: null });
    setAdvanceAdjustAmount('');
  };

  const handleGenerateRent = () => {
    const result = generateMonthlyRent(generateMonth);
    const monthLabel = new Date(generateMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    // Check if trying to generate for current/future month
    if (result.skippedCurrentMonth > 0) {
      toast({ 
        title: "মাস এখনো শেষ হয়নি", 
        description: `${monthLabel} এর ভাড়া জেনারেট করা যাবে না যতক্ষণ না পরের মাস আসে। ভাড়া শুধু সম্পূর্ণ শেষ হওয়া মাসের জন্যই জেনারেট হয়।`,
        variant: "destructive"
      });
      setIsGenerateOpen(false);
      return;
    }
    
    if (result.generated > 0) {
      let description = `Created ${result.generated} pending rent payment${result.generated > 1 ? 's' : ''}.`;
      if (result.alreadyExists > 0) description += ` ${result.alreadyExists} already existed.`;
      if (result.skippedBeforeMoveIn > 0) description += ` ${result.skippedBeforeMoveIn} skipped (before move-in date).`;
      toast({ title: "Rent Generated", description });
    } else if (result.alreadyExists > 0) {
      let description = `Rent for ${monthLabel} already exists for all eligible tenants.`;
      if (result.skippedBeforeMoveIn > 0) description += ` ${result.skippedBeforeMoveIn} tenant(s) not yet moved in.`;
      toast({ title: "Already Generated", description });
    } else if (result.skippedBeforeMoveIn > 0) {
      toast({ 
        title: "No Eligible Tenants", 
        description: `${result.skippedBeforeMoveIn} tenant(s) hadn't moved in yet for ${monthLabel}.`,
        variant: "destructive"
      });
    } else {
      toast({ 
        title: "No Active Tenants", 
        description: "There are no active tenants with assigned rooms.",
        variant: "destructive"
      });
    }
    setIsGenerateOpen(false);
  };

  const paidPayments = payments.filter(p => p.status === 'paid');
  const pendingPayments = payments.filter(p => p.status === 'pending');
  const overduePayments = payments.filter(p => p.status === 'overdue');
  const partialPayments = payments.filter(p => p.status === 'partial');

  const totalCollected = payments.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalPending = [...pendingPayments, ...partialPayments].reduce((sum, p) => sum + p.dueAmount, 0);
  const totalOverdue = overduePayments.reduce((sum, p) => sum + p.dueAmount, 0);

  const getStatusBadge = (status: Payment['status']) => {
    const variants: Record<Payment['status'], string> = {
      paid: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      partial: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      overdue: 'bg-destructive/10 text-destructive border-destructive/20',
    };
    return (
      <Badge variant="outline" className={`${variants[status]} font-medium capitalize`}>
        {status}
      </Badge>
    );
  };

  const PaymentRow = ({ payment }: { payment: Payment }) => {
    const tenant = tenants.find(t => t.id === payment.tenantId);
    const room = rooms.find(r => r.id === payment.roomId);
    
    return (
      <div className="group flex items-center justify-between p-4 rounded-xl bg-card border border-border/50 hover:border-primary/30 hover:shadow-md transition-all duration-200">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Banknote className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-foreground">{tenant?.name || 'Unknown'}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm text-muted-foreground">{room?.name}</span>
              <span className="text-muted-foreground/50">•</span>
              <span className="text-sm text-muted-foreground capitalize">{payment.type}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="font-bold text-lg text-foreground">৳{payment.amount.toLocaleString()}</p>
            {payment.status === 'partial' && (
              <p className="text-xs text-blue-600 dark:text-blue-400">
                Paid: ৳{payment.paidAmount.toLocaleString()} | Due: ৳{payment.dueAmount.toLocaleString()}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {formatMonthDisplay(payment.month, 'short')} • {new Date(payment.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </p>
          </div>
          
          {getStatusBadge(payment.status)}
          
          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {payment.status !== 'paid' && (
              <>
                {tenant && (tenant.advanceDeposit || 0) > 0 && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="h-8 gap-1.5 border-amber-500/50 text-amber-600 hover:bg-amber-500/10" 
                    onClick={() => { setAdvanceAdjustDialog({ open: true, payment }); setAdvanceAdjustAmount(''); }}
                  >
                    <Wallet className="h-3.5 w-3.5" /> Advance
                  </Button>
                )}
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="h-8 gap-1.5" 
                  onClick={() => { setPartialPaymentDialog({ open: true, payment }); setPartialAmount(''); setPartialDate(new Date().toISOString().split('T')[0]); }}
                >
                  <Plus className="h-3.5 w-3.5" /> Partial
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => markAsPaid(payment)}>
                  <Check className="h-3.5 w-3.5" /> Full Pay
                </Button>
              </>
            )}
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 w-8 p-0"
              onClick={() => handleEdit(payment)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            {tenant && room && (
              <Button 
                size="sm" 
                variant="ghost" 
                className="h-8 w-8 p-0"
                onClick={() => generatePaymentReceipt({ payment, tenant, room })}
              >
                <Download className="h-4 w-4" />
              </Button>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Payment</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this payment of ৳{payment.amount.toLocaleString()} for {tenant?.name}? This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => handleDelete(payment)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    );
  };

  const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    trend, 
    variant = 'default' 
  }: { 
    title: string; 
    value: number; 
    icon: React.ElementType; 
    trend?: string;
    variant?: 'default' | 'success' | 'warning' | 'danger';
  }) => {
    const variants = {
      default: 'bg-card border-border/50',
      success: 'bg-emerald-500/5 border-emerald-500/20',
      warning: 'bg-amber-500/5 border-amber-500/20',
      danger: 'bg-destructive/5 border-destructive/20',
    };
    const iconVariants = {
      default: 'bg-primary/10 text-primary',
      success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      danger: 'bg-destructive/10 text-destructive',
    };

    return (
      <Card className={`${variants[variant]} border shadow-sm hover:shadow-md transition-shadow`}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-2xl font-bold text-foreground mt-1">৳{value.toLocaleString()}</p>
              {trend && (
                <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                  <ArrowUpRight className="h-3 w-3" />
                  {trend}
                </div>
              )}
            </div>
            <div className={`h-10 w-10 rounded-xl ${iconVariants[variant]} flex items-center justify-center`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Get all tenants for editing (not just active ones)
  const allTenantsWithRooms = tenants.filter(t => t.roomId);

  return (
    <DashboardLayout>
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Payments</h1>
          <p className="text-muted-foreground mt-1">Track and manage all rent payments</p>
        </div>
        <div className="flex gap-3">
          {invalidPayments.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="gap-2">
                  <Trash className="h-4 w-4" />
                  Clean Invalid ({invalidPayments.length})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clean Invalid Payments</AlertDialogTitle>
                  <AlertDialogDescription>
                    Found {invalidPayments.length} payment{invalidPayments.length !== 1 ? 's' : ''} that were generated before the tenant's move-in date. 
                    {invalidPayments.slice(0, 5).map(p => {
                      const tenant = tenants.find(t => t.id === p.tenantId);
                      return (
                        <span key={p.id} className="block text-sm mt-1">
                          • {tenant?.name}: {new Date(p.month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} - ৳{p.amount.toLocaleString()}
                        </span>
                      );
                    })}
                    {invalidPayments.length > 5 && <span className="block text-sm mt-1">...and {invalidPayments.length - 5} more</span>}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleCleanupInvalidPayments}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete All
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          {orphanPayments.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="gap-2 border-destructive/50 text-destructive hover:bg-destructive/10">
                  <Trash className="h-4 w-4" />
                  Remove Unknown ({orphanPayments.length})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove Unknown Payments?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Found {orphanPayments.length} payment{orphanPayments.length !== 1 ? 's' : ''} that belong to deleted/missing tenants (shown as "Unknown"). This will permanently delete them. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleCleanupOrphanPayments}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete All
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <CalendarPlus className="h-4 w-4" />
                Generate Rent
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Generate Monthly Rent</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <p className="text-sm text-muted-foreground">
                  Create pending rent payments for all active tenants who don't already have rent for the selected month.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="generate-month">Select Month</Label>
                  <Input
                    id="generate-month"
                    type="month"
                    value={generateMonth}
                    onChange={(e) => setGenerateMonth(e.target.value)}
                    className="h-11"
                  />
                </div>
                <div className="flex gap-3 justify-end pt-2">
                  <Button variant="outline" onClick={() => setIsGenerateOpen(false)}>Cancel</Button>
                  <Button onClick={handleGenerateRent} className="gap-2">
                    <CalendarPlus className="h-4 w-4" />
                    Generate
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          
          <Button variant="outline" className="gap-2 border-primary/50 text-primary" onClick={() => { setQuickPayDialog(true); setQuickPayTenantId(''); setQuickPayAmount(''); setQuickPayDate(new Date().toISOString().split('T')[0]); setQuickPayPreview([]); }}>
            <Banknote className="h-4 w-4" />
            Quick Pay
          </Button>

          <Dialog open={isOpen} onOpenChange={(open) => { if (!open) resetForm(); else setIsOpen(true); }}>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-sm">
                <Plus className="h-4 w-4" />
                Record Payment
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingPayment ? 'Edit Payment' : 'Record New Payment'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-5 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="tenant">Tenant</Label>
                  <Select value={formData.tenantId} onValueChange={(value) => setFormData(prev => ({ ...prev, tenantId: value }))}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select a tenant" />
                    </SelectTrigger>
                    <SelectContent>
                      {(editingPayment ? allTenantsWithRooms : activeTenants).map((tenant) => {
                        const room = rooms.find(r => r.id === tenant.roomId);
                        return (
                          <SelectItem key={tenant.id} value={tenant.id}>
                            {tenant.name} ({room?.name})
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Payment Type</Label>
                    <Select value={formData.type} onValueChange={(value) => setFormData(prev => ({ ...prev, type: value as Payment['type'] }))}>
                      <SelectTrigger className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rent">Rent</SelectItem>
                        <SelectItem value="advance">Advance</SelectItem>
                        <SelectItem value="electricity">Electricity</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (৳)</Label>
                    <Input
                      id="amount"
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                      required
                      className="h-11"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="month">For Month</Label>
                    <Input
                      id="month"
                      type="month"
                      value={formData.month}
                      onChange={(e) => setFormData(prev => ({ ...prev, month: e.target.value }))}
                      required
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value as Payment['status'] }))}>
                      <SelectTrigger className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Payment Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    required
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Input
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Any additional notes..."
                    className="h-11"
                  />
                </div>
                <div className="flex gap-3 justify-end pt-2">
                  <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                  <Button type="submit">{editingPayment ? 'Update' : 'Record'} Payment</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          {/* Partial Payment Dialog */}
          <Dialog open={partialPaymentDialog.open} onOpenChange={(open) => setPartialPaymentDialog({ open, payment: open ? partialPaymentDialog.payment : null })}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Record Partial Payment</DialogTitle>
              </DialogHeader>
              {partialPaymentDialog.payment && (
                <div className="space-y-4 pt-2">
                  <div className="p-4 rounded-lg bg-muted/50">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Amount:</span>
                      <span className="font-semibold">৳{partialPaymentDialog.payment.amount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm mt-2">
                      <span className="text-muted-foreground">Already Paid:</span>
                      <span className="font-semibold text-emerald-600">৳{partialPaymentDialog.payment.paidAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm mt-2 pt-2 border-t">
                      <span className="text-muted-foreground">Remaining Due:</span>
                      <span className="font-bold text-destructive">৳{partialPaymentDialog.payment.dueAmount.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="partial-amount">Payment Amount (৳)</Label>
                    <Input
                      id="partial-amount"
                      type="number"
                      value={partialAmount}
                      onChange={(e) => setPartialAmount(e.target.value)}
                      placeholder={`Max: ${partialPaymentDialog.payment.dueAmount}`}
                      max={partialPaymentDialog.payment.dueAmount}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="partial-date">Payment Date</Label>
                    <Input
                      id="partial-date"
                      type="date"
                      value={partialDate}
                      onChange={(e) => setPartialDate(e.target.value)}
                      className="h-11"
                    />
                  </div>
                  <div className="flex gap-3 justify-end pt-2">
                    <Button variant="outline" onClick={() => setPartialPaymentDialog({ open: false, payment: null })}>Cancel</Button>
                    <Button onClick={handlePartialPayment}>Record Payment</Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Advance Adjustment Dialog */}
          <Dialog open={advanceAdjustDialog.open} onOpenChange={(open) => setAdvanceAdjustDialog({ open, payment: open ? advanceAdjustDialog.payment : null })}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-amber-500" />
                  Adjust from Advance
                </DialogTitle>
              </DialogHeader>
              {advanceAdjustDialog.payment && (() => {
                const tenant = tenants.find(t => t.id === advanceAdjustDialog.payment?.tenantId);
                const availableAdvance = tenant?.advanceDeposit || 0;
                const maxAdjust = Math.min(availableAdvance, advanceAdjustDialog.payment.dueAmount);
                return (
                  <div className="space-y-4 pt-2">
                    <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
                      <p className="font-medium text-foreground">{tenant?.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Available Advance: <span className="font-semibold text-amber-600 dark:text-amber-400">৳{availableAdvance.toLocaleString()}</span>
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-muted/50">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Total Amount:</span>
                        <span className="font-semibold">৳{advanceAdjustDialog.payment.amount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-2">
                        <span className="text-muted-foreground">Already Paid:</span>
                        <span className="font-semibold text-emerald-600">৳{advanceAdjustDialog.payment.paidAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-2 pt-2 border-t">
                        <span className="text-muted-foreground">Remaining Due:</span>
                        <span className="font-bold text-destructive">৳{advanceAdjustDialog.payment.dueAmount.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="advance-amount">Amount to Adjust (৳)</Label>
                      <Input
                        id="advance-amount"
                        type="number"
                        value={advanceAdjustAmount}
                        onChange={(e) => setAdvanceAdjustAmount(e.target.value)}
                        placeholder={`Max: ${maxAdjust.toLocaleString()}`}
                        max={maxAdjust}
                        className="h-11"
                      />
                      <p className="text-xs text-muted-foreground">
                        Maximum adjustable: ৳{maxAdjust.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-3 justify-end pt-2">
                      <Button variant="outline" onClick={() => setAdvanceAdjustDialog({ open: false, payment: null })}>Cancel</Button>
                      <Button onClick={handleAdvanceAdjustment} className="bg-amber-600 hover:bg-amber-700">
                        <Wallet className="h-4 w-4 mr-2" />
                        Adjust from Advance
                      </Button>
                    </div>
                  </div>
                );
              })()}
            </DialogContent>
          </Dialog>

          {/* Quick Pay (Auto-Allocate) Dialog */}
          <Dialog open={quickPayDialog} onOpenChange={(open) => { setQuickPayDialog(open); if (!open) { setQuickPayPreview([]); } }}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Banknote className="h-5 w-5 text-primary" />
                  Quick Pay - Auto Allocate
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <p className="text-sm text-muted-foreground">
                  Tenant সিলেক্ট করে amount ও date দিন। সিস্টেম পুরানো মাস থেকে automatically allocate করবে।
                </p>
                <div className="space-y-2">
                  <Label>Tenant</Label>
                  <Select value={quickPayTenantId} onValueChange={(v) => { setQuickPayTenantId(v); computeQuickPayPreview(v, Number(quickPayAmount) || 0); }}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select tenant" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeTenants.map((t) => {
                        const room = rooms.find(r => r.id === t.roomId);
                        const unpaidCount = payments.filter(p => p.tenantId === t.id && p.type === 'rent' && p.status !== 'paid').length;
                        return (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name} ({room?.name}) {unpaidCount > 0 && `- ${unpaidCount} due`}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Amount (৳)</Label>
                    <Input
                      type="number"
                      value={quickPayAmount}
                      onChange={(e) => { setQuickPayAmount(e.target.value); computeQuickPayPreview(quickPayTenantId, Number(e.target.value) || 0); }}
                      placeholder="e.g. 2000"
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Date</Label>
                    <Input
                      type="date"
                      value={quickPayDate}
                      onChange={(e) => setQuickPayDate(e.target.value)}
                      className="h-11"
                    />
                  </div>
                </div>

                {/* Live Preview */}
                {quickPayPreview.length > 0 && (
                  <div className="p-4 rounded-lg bg-muted/50 space-y-2">
                    <p className="text-sm font-semibold text-foreground">Allocation Preview:</p>
                    {quickPayPreview.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{formatMonthDisplay(item.month, 'short')}</span>
                        <span className="flex items-center gap-2">
                          <span className="font-medium text-foreground">৳{item.allocated.toLocaleString()}</span>
                          <Badge variant="outline" className={`text-xs ${item.newStatus === 'paid' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20'}`}>
                            {item.newStatus}
                          </Badge>
                        </span>
                      </div>
                    ))}
                    {(() => {
                      const totalAllocated = quickPayPreview.reduce((s, p) => s + p.allocated, 0);
                      const extra = (Number(quickPayAmount) || 0) - totalAllocated;
                      if (extra > 0) return (
                        <div className="flex justify-between text-sm pt-2 border-t border-border/50">
                          <span className="text-amber-600 dark:text-amber-400">Extra (no more due)</span>
                          <span className="font-medium text-amber-600 dark:text-amber-400">৳{extra.toLocaleString()}</span>
                        </div>
                      );
                      return null;
                    })()}
                  </div>
                )}

                {quickPayTenantId && (Number(quickPayAmount) || 0) > 0 && quickPayPreview.length === 0 && (
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <p className="text-sm text-muted-foreground">এই tenant এর কোনো unpaid rent নেই।</p>
                  </div>
                )}

                <div className="flex gap-3 justify-end pt-2">
                  <Button variant="outline" onClick={() => setQuickPayDialog(false)}>Cancel</Button>
                  <Button onClick={handleQuickPay} disabled={quickPayPreview.length === 0}>
                    <Banknote className="h-4 w-4 mr-2" />
                    Allocate Payment
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
      >
        <StatCard 
          title="Total Collected" 
          value={totalCollected} 
          icon={TrendingUp}
          variant="success"
          trend={`${paidPayments.length} payments`}
        />
        <StatCard 
          title="Pending Amount" 
          value={totalPending} 
          icon={Clock}
          variant="warning"
          trend={`${pendingPayments.length + partialPayments.length} pending/partial`}
        />
        <StatCard 
          title="Overdue Amount" 
          value={totalOverdue} 
          icon={AlertTriangle}
          variant="danger"
          trend={`${overduePayments.length} overdue`}
        />
      </motion.div>

      {/* Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-6 h-12 p-1 bg-muted/50">
          <TabsTrigger value="all" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            All 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{payments.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="paid" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            <Check className="h-3.5 w-3.5" /> Paid 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{paidPayments.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            <Clock className="h-3.5 w-3.5" /> Pending 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{pendingPayments.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="partial" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            <Plus className="h-3.5 w-3.5" /> Partial 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{partialPayments.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="overdue" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            <AlertTriangle className="h-3.5 w-3.5" /> Overdue 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{overduePayments.length}</Badge>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="space-y-3">
          {payments.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Banknote className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No payments recorded yet</p>
                <Button variant="outline" className="mt-4" onClick={() => setIsOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" /> Record First Payment
                </Button>
              </CardContent>
            </Card>
          ) : (
            payments.map(payment => <PaymentRow key={payment.id} payment={payment} />)
          )}
        </TabsContent>
        <TabsContent value="paid" className="space-y-3">
          {paidPayments.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Check className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No paid payments</p>
              </CardContent>
            </Card>
          ) : (
            paidPayments.map(payment => <PaymentRow key={payment.id} payment={payment} />)
          )}
        </TabsContent>
        <TabsContent value="pending" className="space-y-3">
          {pendingPayments.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No pending payments</p>
              </CardContent>
            </Card>
          ) : (
            pendingPayments.map(payment => <PaymentRow key={payment.id} payment={payment} />)
          )}
        </TabsContent>
        <TabsContent value="partial" className="space-y-3">
          {partialPayments.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Plus className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No partial payments</p>
              </CardContent>
            </Card>
          ) : (
            partialPayments.map(payment => <PaymentRow key={payment.id} payment={payment} />)
          )}
        </TabsContent>
        <TabsContent value="overdue" className="space-y-3">
          {overduePayments.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <AlertTriangle className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No overdue payments</p>
              </CardContent>
            </Card>
          ) : (
            overduePayments.map(payment => <PaymentRow key={payment.id} payment={payment} />)
          )}
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default Payments;
