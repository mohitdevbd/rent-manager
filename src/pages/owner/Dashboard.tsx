import { useEffect, useState } from 'react';
import { DoorOpen, Users, CreditCard, AlertCircle, TrendingUp, Zap, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { usePaymentReminders } from '@/hooks/usePaymentReminders';
import { formatMonthDisplay } from '@/lib/dateUtils';

const Dashboard = () => {
  const { rooms, tenants, payments, electricityBills, updatePayment, updateElectricityBill, userRole } = useApp();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [hasCheckedOverdue, setHasCheckedOverdue] = useState(false);

  // Use payment reminders hook
  const { checkOverduePayments } = usePaymentReminders({
    payments,
    electricityBills,
    tenants,
    updatePayment,
    updateElectricityBill,
    userRole,
  });

  // Check for overdue payments on mount (only once)
  useEffect(() => {
    if (userRole === 'owner' && payments.length > 0 && !hasCheckedOverdue) {
      const overdueCount = checkOverduePayments();
      if (overdueCount && overdueCount > 0) {
        toast({
          title: 'Overdue Payments Updated',
          description: `${overdueCount} payment(s) have been marked as overdue.`,
          variant: 'destructive',
        });
      }
      setHasCheckedOverdue(true);
    }
  }, [userRole, payments.length, hasCheckedOverdue, checkOverduePayments, toast]);

  const occupiedRooms = rooms.filter(r => r.status === 'occupied').length;
  const activeTenants = tenants.filter(t => t.isActive).length;
  const pendingPayments = payments.filter(p => p.status === 'pending' || p.status === 'overdue' || p.status === 'partial');
  const totalPendingAmount = pendingPayments.reduce((sum, p) => sum + (p.dueAmount || 0), 0);
  const monthlyRent = rooms.filter(r => r.status === 'occupied').reduce((sum, r) => sum + (r.monthlyRent || 0), 0);
  const totalCollected = payments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);

  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const pendingBills = electricityBills.filter(b => b.status !== 'paid');

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      paid: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      overdue: 'bg-destructive/10 text-destructive border-destructive/20',
    };
    return (
      <Badge variant="outline" className={`${variants[status] || variants.pending} font-medium capitalize`}>
        {status}
      </Badge>
    );
  };

  const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    subtitle,
    variant = 'default' 
  }: { 
    title: string; 
    value: string | number; 
    icon: React.ElementType; 
    subtitle?: string;
    variant?: 'default' | 'success' | 'warning' | 'danger' | 'primary';
  }) => {
    const variants = {
      default: 'bg-card border-border/50',
      primary: 'bg-primary/5 border-primary/20',
      success: 'bg-emerald-500/5 border-emerald-500/20',
      warning: 'bg-amber-500/5 border-amber-500/20',
      danger: 'bg-destructive/5 border-destructive/20',
    };
    const iconVariants = {
      default: 'bg-muted text-muted-foreground',
      primary: 'bg-primary/10 text-primary',
      success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      danger: 'bg-destructive/10 text-destructive',
    };

    return (
      <Card className={`${variants[variant]} border shadow-sm`}>
        <motion.div whileHover={{ scale: 1.02 }} transition={{ duration: 0.2 }}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
              {subtitle && (
                <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                  <ArrowUpRight className="h-3 w-3" />
                  {subtitle}
                </div>
              )}
            </div>
            <div className={`h-10 w-10 rounded-xl ${iconVariants[variant]} flex items-center justify-center`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </CardContent>
        </motion.div>
      </Card>
    );
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-foreground tracking-tight">{t('dashboard')}</h1>
        <p className="text-muted-foreground mt-1">{t('overview')}</p>
      </motion.div>

      {/* Stats Cards */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8"
      >
        <StatCard
          title={t('totalRooms')}
          value={rooms.length}
          icon={DoorOpen}
          variant="primary"
          subtitle={`${occupiedRooms} occupied`}
        />
        <StatCard
          title={t('occupiedRooms')}
          value={`${occupiedRooms}/${rooms.length}`}
          icon={Users}
          variant="success"
          subtitle={`${activeTenants} active tenants`}
        />
        <StatCard
          title={t('monthlyRevenue')}
          value={`৳${monthlyRent.toLocaleString()}`}
          icon={TrendingUp}
          variant="success"
          subtitle={`৳${totalCollected.toLocaleString()} collected`}
        />
        <StatCard
          title={t('pendingDues')}
          value={`৳${totalPendingAmount.toLocaleString()}`}
          icon={AlertCircle}
          variant="danger"
          subtitle={`${pendingPayments.length} pending`}
        />
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="grid gap-6 lg:grid-cols-2"
      >
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-lg">
              <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
                <CreditCard className="h-4 w-4 text-primary" />
              </div>
              {t('recentPayments')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {recentPayments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CreditCard className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p>No payments yet</p>
                </div>
              ) : (
                recentPayments.map((payment) => {
                  const tenant = tenants.find(t => t.id === payment.tenantId);
                  const room = rooms.find(r => r.id === payment.roomId);
                  return (
                    <div key={payment.id} className="flex items-center justify-between rounded-xl bg-muted/30 hover:bg-muted/50 p-4 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                          {tenant?.name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{tenant?.name || 'Unknown'}</p>
                          <p className="text-sm text-muted-foreground">
                            {room?.name || '-'} • {payment.type ? payment.type.charAt(0).toUpperCase() + payment.type.slice(1) : 'Payment'} • {payment.month ? formatMonthDisplay(payment.month, 'short') : '-'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-foreground">৳{payment.amount.toLocaleString()}</p>
                        {getStatusBadge(payment.status)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-lg">
              <div className="h-9 w-9 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              {t('pendingElectricityBills')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {pendingBills.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Zap className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p>{t('noPendingBills')}</p>
                </div>
              ) : (
                pendingBills.map((bill) => {
                  const tenant = tenants.find(t => t.id === bill.tenantId);
                  const room = rooms.find(r => r.id === bill.roomId);
                  return (
                    <div key={bill.id} className="flex items-center justify-between rounded-xl bg-muted/30 hover:bg-muted/50 p-4 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 font-semibold text-sm">
                          {tenant?.name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{tenant?.name || 'Unknown'}</p>
                          <p className="text-sm text-muted-foreground">
                            {room?.name} • {bill.unitsConsumed} units
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-foreground">৳{bill.totalAmount.toLocaleString()}</p>
                        {getStatusBadge(bill.status)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
};

export default Dashboard;
