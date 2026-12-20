import { useState } from 'react';
import { Plus, Check, Zap, Pencil, Trash2, TrendingUp, Clock, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/hooks/use-toast';
import { ElectricityBill } from '@/types';

const Electricity = () => {
  const { rooms, tenants, electricityBills, addElectricityBill, updateElectricityBill, deleteElectricityBill } = useApp();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<ElectricityBill | null>(null);
  const [formData, setFormData] = useState({
    roomId: '',
    month: new Date().toISOString().substring(0, 7),
    previousReading: '',
    currentReading: '',
    ratePerUnit: '7',
    dueDate: '',
  });

  const occupiedRooms = rooms.filter(r => r.status === 'occupied');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const room = rooms.find(r => r.id === formData.roomId);
    if (!room) {
      toast({ title: "Room not found", variant: "destructive" });
      return;
    }
    // Find tenant by roomId OR by room's tenantId (backward compat)
    const tenant = tenants.find(t => t.roomId === room.id || t.id === room.tenantId);
    if (!tenant) {
      toast({ title: "No tenant found for this room", variant: "destructive" });
      return;
    }

    const ratePerUnit = Number(formData.ratePerUnit);
    const unitsConsumed = Number(formData.currentReading) - Number(formData.previousReading);
    const totalAmount = unitsConsumed * ratePerUnit;

    if (editingBill) {
      updateElectricityBill(editingBill.id, {
        roomId: formData.roomId,
        tenantId: tenant.id,
        month: formData.month,
        previousReading: Number(formData.previousReading),
        currentReading: Number(formData.currentReading),
        unitsConsumed,
        ratePerUnit,
        totalAmount,
        dueDate: formData.dueDate,
      });
      toast({ title: "Electricity bill updated successfully" });
    } else {
      addElectricityBill({
        roomId: formData.roomId,
        tenantId: tenant.id,
        month: formData.month,
        previousReading: Number(formData.previousReading),
        currentReading: Number(formData.currentReading),
        unitsConsumed,
        ratePerUnit,
        totalAmount,
        status: 'pending',
        dueDate: formData.dueDate,
      });
      toast({ title: "Electricity bill added successfully" });
    }
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      roomId: '',
      month: new Date().toISOString().substring(0, 7),
      previousReading: '',
      currentReading: '',
      ratePerUnit: '7',
      dueDate: '',
    });
    setEditingBill(null);
    setIsOpen(false);
  };

  const handleEdit = (bill: ElectricityBill) => {
    setEditingBill(bill);
    setFormData({
      roomId: bill.roomId,
      month: bill.month,
      previousReading: bill.previousReading.toString(),
      currentReading: bill.currentReading.toString(),
      ratePerUnit: bill.ratePerUnit.toString(),
      dueDate: bill.dueDate,
    });
    setIsOpen(true);
  };

  const handleDelete = (bill: ElectricityBill) => {
    deleteElectricityBill(bill.id);
    toast({ title: "Electricity bill deleted successfully" });
  };

  const markAsPaid = (bill: ElectricityBill) => {
    updateElectricityBill(bill.id, { status: 'paid' });
    toast({ title: "Bill marked as paid" });
  };

  const paidBills = electricityBills.filter(b => b.status === 'paid');
  const pendingBills = electricityBills.filter(b => b.status === 'pending');
  const overdueBills = electricityBills.filter(b => b.status === 'overdue');

  const totalCollected = paidBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalPending = pendingBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalOverdue = overdueBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalUnits = electricityBills.reduce((sum, b) => sum + b.unitsConsumed, 0);

  const getStatusBadge = (status: ElectricityBill['status']) => {
    const variants = {
      paid: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      overdue: 'bg-destructive/10 text-destructive border-destructive/20',
    };
    return (
      <Badge variant="outline" className={`${variants[status]} font-medium capitalize`}>
        {status}
      </Badge>
    );
  };

  const BillRow = ({ bill }: { bill: ElectricityBill }) => {
    const room = rooms.find(r => r.id === bill.roomId);
    const tenant = tenants.find(t => t.id === bill.tenantId);
    
    return (
      <div className="group flex items-center justify-between p-4 rounded-xl bg-card border border-border/50 hover:border-primary/30 hover:shadow-md transition-all duration-200">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
            <Zap className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="font-semibold text-foreground">{room?.name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm text-muted-foreground">{tenant?.name}</span>
              <span className="text-muted-foreground/50">•</span>
              <span className="text-sm text-muted-foreground">
                {new Date(bill.month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Reading</p>
            <p className="text-sm font-medium text-foreground">{bill.previousReading} → {bill.currentReading}</p>
          </div>
          
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Units</p>
            <p className="font-bold text-foreground">{bill.unitsConsumed}</p>
          </div>
          
          <div className="text-right min-w-[100px]">
            <p className="font-bold text-lg text-foreground">৳{bill.totalAmount.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">@৳{bill.ratePerUnit}/unit</p>
          </div>
          
          {getStatusBadge(bill.status)}
          
          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {bill.status !== 'paid' && (
              <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => markAsPaid(bill)}>
                <Check className="h-3.5 w-3.5" /> Pay
              </Button>
            )}
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 w-8 p-0"
              onClick={() => handleEdit(bill)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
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
                  <AlertDialogTitle>Delete Electricity Bill</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this bill of ৳{bill.totalAmount.toLocaleString()} for {room?.name}? This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => handleDelete(bill)}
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
    value: string | number; 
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
      default: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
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
              <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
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
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Electricity Bills</h1>
          <p className="text-muted-foreground mt-1">Manage electricity meter readings and bills</p>
        </div>
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) resetForm(); else setIsOpen(true); }}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-sm">
              <Plus className="h-4 w-4" />
              Add Bill
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingBill ? 'Edit Electricity Bill' : 'Add Electricity Bill'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-5 pt-2">
              <div className="space-y-2">
                <Label htmlFor="room">Room</Label>
                <Select value={formData.roomId} onValueChange={(value) => setFormData(prev => ({ ...prev, roomId: value }))}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select room" />
                  </SelectTrigger>
                  <SelectContent>
                    {occupiedRooms.map((room) => {
                      // Find tenant by roomId OR tenantId for backward compatibility
                      const tenant = tenants.find(t => t.roomId === room.id || t.id === room.tenantId);
                      return (
                        <SelectItem key={room.id} value={room.id}>
                          {room.name} - {tenant?.name || 'No Tenant'}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="month">Billing Month</Label>
                <Input
                  id="month"
                  type="month"
                  value={formData.month}
                  onChange={(e) => setFormData(prev => ({ ...prev, month: e.target.value }))}
                  required
                  className="h-11"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prev">Previous Reading</Label>
                  <Input
                    id="prev"
                    type="number"
                    value={formData.previousReading}
                    onChange={(e) => setFormData(prev => ({ ...prev, previousReading: e.target.value }))}
                    required
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="curr">Current Reading</Label>
                  <Input
                    id="curr"
                    type="number"
                    value={formData.currentReading}
                    onChange={(e) => setFormData(prev => ({ ...prev, currentReading: e.target.value }))}
                    required
                    className="h-11"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rate">Rate per unit (৳)</Label>
                <Input
                  id="rate"
                  type="number"
                  step="0.01"
                  value={formData.ratePerUnit}
                  onChange={(e) => setFormData(prev => ({ ...prev, ratePerUnit: e.target.value }))}
                  required
                  className="h-11"
                />
              </div>
              {formData.previousReading && formData.currentReading && formData.ratePerUnit && (
                <div className="rounded-xl bg-muted/50 p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Units Consumed:</span>
                    <span className="font-medium text-foreground">
                      {Number(formData.currentReading) - Number(formData.previousReading)} units
                    </span>
                  </div>
                  <div className="flex justify-between text-sm mt-2">
                    <span className="text-muted-foreground">Rate per unit:</span>
                    <span className="text-foreground">৳{formData.ratePerUnit}</span>
                  </div>
                  <div className="flex justify-between mt-2 pt-2 border-t border-border">
                    <span className="font-medium text-foreground">Total Amount:</span>
                    <span className="font-bold text-primary">
                      ৳{((Number(formData.currentReading) - Number(formData.previousReading)) * Number(formData.ratePerUnit)).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="due">Due Date</Label>
                <Input
                  id="due"
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                  required
                  className="h-11"
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                <Button type="submit">{editingBill ? 'Update' : 'Add'} Bill</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Stats Cards */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8"
      >
        <StatCard 
          title="Total Units" 
          value={`${totalUnits.toLocaleString()} kWh`} 
          icon={Zap}
          variant="default"
          trend={`${electricityBills.length} bills`}
        />
        <StatCard 
          title="Collected" 
          value={`৳${totalCollected.toLocaleString()}`} 
          icon={TrendingUp}
          variant="success"
          trend={`${paidBills.length} paid`}
        />
        <StatCard 
          title="Pending" 
          value={`৳${totalPending.toLocaleString()}`} 
          icon={Clock}
          variant="warning"
          trend={`${pendingBills.length} pending`}
        />
        <StatCard 
          title="Overdue" 
          value={`৳${totalOverdue.toLocaleString()}`} 
          icon={AlertTriangle}
          variant="danger"
          trend={`${overdueBills.length} overdue`}
        />
      </motion.div>

      {/* Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-6 h-12 p-1 bg-muted/50">
          <TabsTrigger value="all" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            All 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{electricityBills.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="paid" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            <Check className="h-3.5 w-3.5" /> Paid 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{paidBills.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            <Clock className="h-3.5 w-3.5" /> Pending 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{pendingBills.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="overdue" className="gap-2 h-10 px-4 data-[state=active]:shadow-sm">
            <AlertTriangle className="h-3.5 w-3.5" /> Overdue 
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{overdueBills.length}</Badge>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="space-y-3">
          {electricityBills.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Zap className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No electricity bills recorded yet</p>
                <Button variant="outline" className="mt-4" onClick={() => setIsOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" /> Add First Bill
                </Button>
              </CardContent>
            </Card>
          ) : (
            electricityBills.map(bill => <BillRow key={bill.id} bill={bill} />)
          )}
        </TabsContent>
        <TabsContent value="paid" className="space-y-3">
          {paidBills.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Check className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No paid bills</p>
              </CardContent>
            </Card>
          ) : (
            paidBills.map(bill => <BillRow key={bill.id} bill={bill} />)
          )}
        </TabsContent>
        <TabsContent value="pending" className="space-y-3">
          {pendingBills.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No pending bills</p>
              </CardContent>
            </Card>
          ) : (
            pendingBills.map(bill => <BillRow key={bill.id} bill={bill} />)
          )}
        </TabsContent>
        <TabsContent value="overdue" className="space-y-3">
          {overdueBills.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <AlertTriangle className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No overdue bills</p>
              </CardContent>
            </Card>
          ) : (
            overdueBills.map(bill => <BillRow key={bill.id} bill={bill} />)
          )}
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default Electricity;
