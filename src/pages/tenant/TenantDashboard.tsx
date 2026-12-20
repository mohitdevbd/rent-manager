import { Link } from 'react-router-dom';
import { DoorOpen, CreditCard, Wallet, Calendar, Bell, AlertTriangle, FileText, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/common/PageHeader';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { formatMonthDisplay, formatDateDisplay } from '@/lib/dateUtils';
import { cn } from '@/lib/utils';

const TenantDashboard = () => {
  const { rooms, tenants, payments, electricityBills, currentTenantId } = useApp();
  const { t } = useLanguage();

  const tenant = tenants.find(t => t.id === currentTenantId);
  const room = rooms.find(r => r.id === tenant?.roomId);
  
  usePushNotifications({ 
    tenantPhone: tenant?.phone, 
    enabled: !!tenant?.phone 
  });
  
  const myPayments = payments.filter(p => p.tenantId === currentTenantId);
  const myBills = electricityBills.filter(b => b.tenantId === currentTenantId);
  
  const pendingPayments = myPayments.filter(p => p.status !== 'paid');
  const pendingBills = myBills.filter(b => b.status !== 'paid');
  
  // Calculate overdue items with days
  // For rent: due on 10th of the NEXT month (e.g., Jan 2026 rent is due by Feb 10, 2026)
  const calculateDaysOverdue = (month: string, dueDate?: string) => {
    const today = new Date();
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayDay = today.getDate();
    
    if (dueDate) {
      // Parse dueDate as YYYY-MM-DD to avoid timezone issues
      const [year, mon, day] = dueDate.split('-').map(Number);
      const dueYear = year;
      const dueMonth = mon - 1; // 0-indexed
      const dueDay = day;
      
      // Compare using local date components
      const todayValue = todayYear * 10000 + todayMonth * 100 + todayDay;
      const dueValue = dueYear * 10000 + dueMonth * 100 + dueDay;
      
      if (todayValue <= dueValue) return 0;
      
      // Calculate days difference
      const todayDate = new Date(todayYear, todayMonth, todayDay);
      const dueDateObj = new Date(dueYear, dueMonth, dueDay);
      const diff = Math.floor((todayDate.getTime() - dueDateObj.getTime()) / (1000 * 60 * 60 * 24));
      return diff > 0 ? diff : 0;
    }
    
    // For rent: due on 10th of the NEXT month
    const [year, monthNum] = month.split('-').map(Number);
    // Payment month is e.g., 2026-01 (January), due date is Feb 10, 2026
    const dueMonth = monthNum; // Next month (0-indexed: Jan=0, so monthNum=1 becomes Feb which is index 1)
    let dueYear = year;
    if (monthNum === 12) {
      dueYear = year + 1; // December rent due in January next year
    }
    const dueDateDay = 10;
    
    // Compare using local date components
    const todayValue = todayYear * 10000 + todayMonth * 100 + todayDay;
    const dueValue = dueYear * 10000 + (dueMonth) * 100 + dueDateDay; // dueMonth is already next month in 1-indexed
    
    // Correct: dueMonth should be 0-indexed for comparison
    const dueMonthIndex = dueMonth === 12 ? 0 : dueMonth; // Convert to 0-indexed (Jan=0)
    const correctedDueValue = dueYear * 10000 + dueMonthIndex * 100 + dueDateDay;
    
    if (todayValue <= correctedDueValue) return 0;
    
    // Calculate days difference
    const todayDate = new Date(todayYear, todayMonth, todayDay);
    const dueDateObj = new Date(dueYear, dueMonthIndex, dueDateDay);
    const diff = Math.floor((todayDate.getTime() - dueDateObj.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  const overduePayments = myPayments.filter(p => p.status === 'overdue');
  const overdueBills = myBills.filter(b => b.status === 'overdue');
  
  const pendingRentDue = pendingPayments.filter(p => p.type === 'rent').reduce((sum, p) => sum + p.dueAmount, 0);
  const pendingElectricityDue = pendingBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const pendingOtherDue = pendingPayments.filter(p => p.type !== 'rent').reduce((sum, p) => sum + p.dueAmount, 0);
  const totalDue = pendingRentDue + pendingElectricityDue + pendingOtherDue;

  // Activity history - paid, partial payments AND all advance/advance_adjustment type payments (regardless of status)
  const activityHistory = [...myPayments]
    .filter(p => p.status === 'paid' || p.status === 'partial' || p.type === 'advance' || p.type === 'advance_adjustment')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  // Critical pending dues (overdue items)
  const criticalDues = [
    ...overduePayments.map(p => ({
      id: p.id,
      type: p.type,
      month: p.month,
      amount: p.dueAmount,
      daysOverdue: calculateDaysOverdue(p.month),
      isElectricity: false
    })),
    ...overdueBills.map(b => ({
      id: b.id,
      type: 'electricity',
      month: b.month,
      amount: b.totalAmount,
      daysOverdue: calculateDaysOverdue(b.month, b.dueDate),
      isElectricity: true
    }))
  ].sort((a, b) => b.daysOverdue - a.daysOverdue);

  if (!tenant) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-muted-foreground">{t('tenantNotFound')}</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <PageHeader 
        title={`${t('welcome')}, ${tenant.name}`}
        description={t('viewRentalInfo')}
      />

      {/* Stats Cards Row */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5 mb-8"
      >
        {/* Room */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <DoorOpen className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('yourRoom')}</p>
                <p className="font-semibold text-foreground truncate">{room?.name || t('notAssigned')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Rent */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                <CreditCard className="h-5 w-5 text-blue-500" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('monthlyRent')}</p>
                <p className="font-semibold text-foreground">৳{(room?.monthlyRent || 0).toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Advance Balance */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5 text-amber-500" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('advanceBalance') || 'Advance Balance'}</p>
                <p className="font-semibold text-foreground">৳{(tenant.advanceDeposit || 0).toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Due - Highlighted */}
        <Card className={cn(
          "border-2",
          totalDue > 0 ? "border-destructive/50 bg-destructive/5" : "border-emerald-500/50 bg-emerald-500/5"
        )}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={cn(
                "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
                totalDue > 0 ? "bg-destructive/10" : "bg-emerald-500/10"
              )}>
                <Bell className={cn("h-5 w-5", totalDue > 0 ? "text-destructive" : "text-emerald-500")} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('totalDue')}</p>
                <p className={cn(
                  "font-bold text-lg",
                  totalDue > 0 ? "text-destructive" : "text-emerald-600"
                )}>৳{totalDue.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Move-in Date */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('moveInDate')}</p>
                <p className="font-semibold text-foreground">{formatDateDisplay(tenant.moveInDate, { month: 'numeric', day: 'numeric', year: 'numeric' })}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Activity History & Pending Dues */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="grid gap-6 lg:grid-cols-2"
      >
        {/* Activity History */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-muted-foreground" />
                {t('recentPayments') || 'Activity History'}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {activityHistory.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{t('noPaymentHistory')}</p>
              ) : (
                activityHistory.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-muted/50 flex items-center justify-center">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground capitalize">
                          {t(payment.type) || payment.type} - {formatMonthDisplay(payment.month, 'long')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Due Date: {payment.month}-01
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">৳{payment.amount.toLocaleString()}</p>
                      <Badge 
                        variant="outline" 
                        className={cn(
                          "text-xs font-medium",
                          payment.status === 'paid' && "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
                          payment.status === 'pending' && "bg-amber-500/10 text-amber-600 border-amber-500/20",
                          payment.status === 'partial' && "bg-blue-500/10 text-blue-600 border-blue-500/20",
                          payment.status === 'overdue' && "bg-destructive/10 text-destructive border-destructive/20"
                        )}
                      >
                        {payment.status === 'paid' ? 'PAID' : 
                         payment.status === 'partial' ? 'PARTIAL' : 
                         payment.status === 'overdue' ? 'OVERDUE' : 'UNPAID'}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
            {activityHistory.length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <Link to="/tenant/payments" className="flex items-center justify-center gap-1 text-sm text-primary hover:underline">
                  View Full History
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Dues */}
        <Card className={criticalDues.length > 0 ? "border-destructive/30" : ""}>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg text-destructive">
                  {t('pendingDuesSection') || 'Pending Dues'}
                </CardTitle>
                {criticalDues.length > 0 && (
                  <p className="text-sm text-muted-foreground mt-1">Please settle these items immediately</p>
                )}
              </div>
              {criticalDues.length > 0 && (
                <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {criticalDues.length === 0 && pendingPayments.length === 0 && pendingBills.length === 0 ? (
                <div className="text-center py-8">
                  <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                    <CreditCard className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="mt-3 font-medium text-foreground">{t('allClear') || 'All Clear!'}</p>
                  <p className="text-sm text-muted-foreground">{t('noPendingDues') || 'No pending dues'}</p>
                </div>
              ) : (
                <>
                  {/* Critical/Overdue Items */}
                  {criticalDues.map((due) => (
                    <div key={due.id} className="flex items-center justify-between p-3 rounded-lg bg-destructive/5 border border-destructive/10">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-destructive/10 flex items-center justify-center">
                          <AlertTriangle className="h-4 w-4 text-destructive" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground capitalize">
                            {t(due.type) || due.type} - {formatMonthDisplay(due.month, 'short')}
                          </p>
                          <p className="text-xs text-destructive font-medium">
                            {due.daysOverdue} DAYS OVERDUE
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">৳{due.amount.toLocaleString()}</p>
                        <Badge className="bg-destructive text-destructive-foreground text-xs">
                          CRITICAL
                        </Badge>
                      </div>
                    </div>
                  ))}

                  {/* Non-overdue pending items */}
                  {pendingPayments.filter(p => p.status !== 'overdue').map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between p-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-amber-500/10 flex items-center justify-center">
                          <CreditCard className="h-4 w-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground capitalize">
                            {t(payment.type) || payment.type} - {formatMonthDisplay(payment.month, 'short')}
                          </p>
                          {payment.status === 'partial' && (
                            <p className="text-xs text-blue-600">
                              Paid: ৳{payment.paidAmount.toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">৳{payment.dueAmount.toLocaleString()}</p>
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-xs">
                          {payment.status === 'partial' ? 'PARTIAL' : 'PENDING'}
                        </Badge>
                      </div>
                    </div>
                  ))}

                  {/* Pending electricity bills (non-overdue) */}
                  {pendingBills.filter(b => b.status !== 'overdue').map((bill) => (
                    <div key={bill.id} className="flex items-center justify-between p-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-amber-500/10 flex items-center justify-center">
                          <CreditCard className="h-4 w-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {t('electricityBills') || 'Electricity'} - {formatMonthDisplay(bill.month, 'short')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">৳{bill.totalAmount.toLocaleString()}</p>
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-xs">
                          PENDING
                        </Badge>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Total Summary */}
            {totalDue > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex justify-between items-center p-3 rounded-lg bg-muted/30">
                  <span className="font-medium text-muted-foreground">Total Due to Owner</span>
                  <span className="text-xl font-bold text-destructive">৳{totalDue.toLocaleString()}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
};

export default TenantDashboard;
