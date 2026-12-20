import { useState } from 'react';
import { Download, FileText, Calendar, Wallet, AlertCircle, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tenant, Payment, ElectricityBill, Room } from '@/types';
import { StatusBadge } from '@/components/common/StatusBadge';
import { generateTenantStatement } from '@/utils/generateStatement';
import { formatMonthDisplay } from '@/lib/dateUtils';

interface TenantDetailsDialogProps {
  tenant: Tenant;
  room: Room | undefined;
  payments: Payment[];
  electricityBills: ElectricityBill[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const TenantDetailsDialog = ({
  tenant,
  room,
  payments,
  electricityBills,
  open,
  onOpenChange,
}: TenantDetailsDialogProps) => {
  const [statementType, setStatementType] = useState<'monthly' | 'yearly' | 'custom'>('monthly');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const { toast } = useToast();

  // Calculate tenant financial summary
  const tenantPayments = payments.filter(p => p.tenantId === tenant.id);
  const tenantBills = electricityBills.filter(b => b.tenantId === tenant.id);
  
  const pendingPayments = tenantPayments.filter(p => p.status === 'pending' || p.status === 'partial');
  const overduePayments = tenantPayments.filter(p => p.status === 'overdue');
  const totalPending = pendingPayments.reduce((sum, p) => sum + p.dueAmount, 0);
  const totalOverdue = overduePayments.reduce((sum, p) => sum + p.dueAmount, 0);
  const pendingElectricity = tenantBills.filter(b => b.status !== 'paid').reduce((sum, b) => sum + b.totalAmount, 0);
  const totalDue = totalPending + totalOverdue + pendingElectricity;

  // Get available months and years for selection
  const getAvailableMonths = () => {
    const months: string[] = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(date.toISOString().slice(0, 7));
    }
    return months;
  };

  const getAvailableYears = () => {
    const years: string[] = [];
    const currentYear = new Date().getFullYear();
    for (let i = 0; i < 5; i++) {
      years.push((currentYear - i).toString());
    }
    return years;
  };

  const handleDownloadStatement = () => {
    let startDate: Date;
    let endDate: Date;
    let periodLabel: string;

    if (statementType === 'monthly') {
      if (!selectedMonth) {
        toast({ title: 'মাস সিলেক্ট করুন', description: 'Statement download করতে প্রথমে একটি মাস বেছে নিন।', variant: 'destructive' });
        return;
      }
      startDate = new Date(selectedMonth + '-01');
      endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
      periodLabel = startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } else if (statementType === 'yearly') {
      if (!selectedYear) {
        toast({ title: 'বছর সিলেক্ট করুন', description: 'Statement download করতে প্রথমে একটি বছর বেছে নিন।', variant: 'destructive' });
        return;
      }
      startDate = new Date(`${selectedYear}-01-01`);
      endDate = new Date(`${selectedYear}-12-31`);
      periodLabel = `Year ${selectedYear}`;
    } else {
      if (!customStartDate || !customEndDate) {
        toast({ title: 'তারিখ দিন', description: 'Start ও End তারিখ দুটোই দিতে হবে।', variant: 'destructive' });
        return;
      }
      startDate = new Date(customStartDate);
      endDate = new Date(customEndDate);
      periodLabel = `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`;
    }

    // Filter by payment month (YYYY-MM) rather than date for accurate results
    const startMonth = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`;
    const endMonth = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}`;
    
    const filteredPayments = tenantPayments.filter(p => {
      return p.month >= startMonth && p.month <= endMonth;
    });

    const filteredBills = tenantBills.filter(b => {
      return b.month >= startMonth && b.month <= endMonth;
    });

    generateTenantStatement({
      tenant,
      room,
      payments: filteredPayments,
      electricityBills: filteredBills,
      periodLabel,
      startDate,
      endDate,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
              {tenant.name.charAt(0)}
            </div>
            <div>
              <span className="text-xl">{tenant.name}</span>
              <p className="text-sm font-normal text-muted-foreground">{room?.name || 'No room assigned'}</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Financial Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Wallet className="h-4 w-4" />
                Advance
              </div>
              <p className="text-xl font-bold text-foreground mt-1">
                ৳{(tenant.advanceDeposit || 0).toLocaleString()}
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-amber-500/5 border-amber-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <AlertCircle className="h-4 w-4 text-amber-500" />
                Pending
              </div>
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                ৳{totalPending.toLocaleString()}
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-destructive/5 border-destructive/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <AlertCircle className="h-4 w-4 text-destructive" />
                Overdue
              </div>
              <p className="text-xl font-bold text-destructive mt-1">
                ৳{totalOverdue.toLocaleString()}
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-blue-500/5 border-blue-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <FileText className="h-4 w-4 text-blue-500" />
                Total Due
              </div>
              <p className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                ৳{totalDue.toLocaleString()}
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="transactions" className="mt-4">
          <TabsList className="w-full">
            <TabsTrigger value="transactions" className="flex-1">Transactions</TabsTrigger>
            <TabsTrigger value="statement" className="flex-1">Download Statement</TabsTrigger>
          </TabsList>

          <TabsContent value="transactions" className="mt-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Transaction History</CardTitle>
              </CardHeader>
              <CardContent>
                {tenantPayments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No transactions found</p>
                  </div>
                ) : (
                  <div className="max-h-[300px] overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Month</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Paid</TableHead>
                          <TableHead>Due</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tenantPayments
                          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                          .map((payment) => (
                            <TableRow key={payment.id}>
                              <TableCell className="capitalize font-medium">{payment.type.replace('_', ' ')}</TableCell>
                              <TableCell>
                                {formatMonthDisplay(payment.month, 'short')}
                              </TableCell>
                              <TableCell>৳{payment.amount.toLocaleString()}</TableCell>
                              <TableCell className="text-emerald-600 dark:text-emerald-400">
                                ৳{payment.paidAmount.toLocaleString()}
                              </TableCell>
                              <TableCell className="text-destructive">
                                ৳{payment.dueAmount.toLocaleString()}
                              </TableCell>
                              <TableCell><StatusBadge status={payment.status} /></TableCell>
                              <TableCell className="text-muted-foreground">
                                {new Date(payment.date).toLocaleDateString()}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {/* Electricity Bills */}
                {tenantBills.length > 0 && (
                  <>
                    <h4 className="font-semibold mt-6 mb-3">Electricity Bills</h4>
                    <div className="max-h-[200px] overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Month</TableHead>
                            <TableHead>Units</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Due Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {tenantBills
                            .sort((a, b) => new Date(b.month).getTime() - new Date(a.month).getTime())
                            .map((bill) => (
                              <TableRow key={bill.id}>
                                <TableCell>
                                  {new Date(bill.month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                </TableCell>
                                <TableCell>{bill.unitsConsumed} units</TableCell>
                                <TableCell>৳{bill.totalAmount.toLocaleString()}</TableCell>
                                <TableCell><StatusBadge status={bill.status} /></TableCell>
                                <TableCell className="text-muted-foreground">
                                  {new Date(bill.dueDate).toLocaleDateString()}
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="statement" className="mt-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Generate Statement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Statement Type</Label>
                  <Select value={statementType} onValueChange={(v: 'monthly' | 'yearly' | 'custom') => setStatementType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                      <SelectItem value="custom">Custom Date Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {statementType === 'monthly' && (
                  <div className="space-y-2">
                    <Label>Select Month</Label>
                    <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableMonths().map((month) => (
                          <SelectItem key={month} value={month}>
                            {new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {statementType === 'yearly' && (
                  <div className="space-y-2">
                    <Label>Select Year</Label>
                    <Select value={selectedYear} onValueChange={setSelectedYear}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableYears().map((year) => (
                          <SelectItem key={year} value={year}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {statementType === 'custom' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Date</Label>
                      <Input
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>End Date</Label>
                      <Input
                        type="date"
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <Button 
                  className="w-full gap-2" 
                  onClick={handleDownloadStatement}
                  disabled={
                    (statementType === 'monthly' && !selectedMonth) ||
                    (statementType === 'yearly' && !selectedYear) ||
                    (statementType === 'custom' && (!customStartDate || !customEndDate))
                  }
                >
                  <Download className="h-4 w-4" />
                  Download Statement (PDF)
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
