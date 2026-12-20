import { useState } from 'react';
import { Plus, Pencil, Trash2, Phone, Mail, Users, UserCheck, Calendar, Lock, Loader2, Eye } from 'lucide-react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/hooks/use-toast';
import { Tenant } from '@/types';
import { TenantDetailsDialog } from '@/components/tenants/TenantDetailsDialog';

import { authenticatedRequest } from '@/lib/auth';
import { generateId } from '@/lib/id';

const Tenants = () => {
  const { rooms, tenants, payments, electricityBills, addTenant, updateTenant, deleteTenant, addPayment } = useApp();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    roomId: '',
    moveInDate: '',
    advanceDeposit: '',
    password: '',
  });

  // Get rooms that are truly available (not occupied by other tenants)
  // A room is available if: status is 'available' OR it's the current tenant's room (when editing)
  const getAvailableRooms = () => {
    const occupiedRoomIds = new Set(
      tenants
        .filter(t => t.roomId && (!editingTenant || t.id !== editingTenant.id))
        .map(t => t.roomId)
    );
    return rooms.filter(r => 
      !occupiedRoomIds.has(r.id) || (editingTenant && r.id === editingTenant.roomId)
    );
  };
  
  const roomsForSelect = getAvailableRooms();

  // Normalize date to YYYY-MM-DD format
  const normalizeDate = (dateStr: string): string => {
    if (!dateStr) return new Date().toISOString().slice(0, 10);
    // Already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    // ISO format
    const d = new Date(dateStr);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    return dateStr;
  };

  // Extract YYYY-MM from date
  const toYYYYMM = (dateStr: string): string => normalizeDate(dateStr).slice(0, 7);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Check if room is already occupied by another tenant
      if (formData.roomId) {
        const existingTenant = tenants.find(
          t => t.roomId === formData.roomId && (!editingTenant || t.id !== editingTenant.id)
        );
        if (existingTenant) {
          toast({ 
            title: "Room already occupied", 
            description: `Room is assigned to ${existingTenant.name}. Please choose another room.`,
            variant: "destructive" 
          });
          setIsSubmitting(false);
          return;
        }
      }

      const normalizedMoveInDate = normalizeDate(formData.moveInDate);

      if (editingTenant) {
        await updateTenant(editingTenant.id, {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          roomId: formData.roomId || undefined,
          moveInDate: normalizedMoveInDate,
          advanceDeposit: Number(formData.advanceDeposit),
          password: formData.password || undefined,
        });
        
        toast({ title: "Tenant updated successfully" });
      } else {
        const newTenantId = generateId();

        const result = await authenticatedRequest('addTenant', {
          tenant: {
            id: newTenantId,
            name: formData.name,
            phone: formData.phone,
            roomId: formData.roomId || '',
            moveInDate: normalizedMoveInDate,
            advanceAmount: Number(formData.advanceDeposit) || 0,
            loginPin: formData.password || '',
          }
        });

        if (!result.success) {
          throw new Error(result.error || 'Failed to add tenant');
        }

        // Use the same ID that was sent to backend for advance payment consistency
        addTenant({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          roomId: formData.roomId || undefined,
          moveInDate: normalizedMoveInDate,
          advanceDeposit: Number(formData.advanceDeposit),
          isActive: true,
          password: formData.password || undefined,
        }, newTenantId);
        
        if (formData.roomId && Number(formData.advanceDeposit) > 0) {
          const advanceAmount = Number(formData.advanceDeposit);
          addPayment({
            tenantId: newTenantId,
            roomId: formData.roomId,
            type: 'advance',
            amount: advanceAmount,
            paidAmount: advanceAmount,
            dueAmount: 0,
            date: normalizedMoveInDate,
            month: toYYYYMM(normalizedMoveInDate),
            status: 'paid',
            notes: 'Security deposit',
          });
        }
        
        toast({ title: "Tenant added successfully" });
      }
      resetForm();
    } catch {
      toast({ title: "Error", description: "Failed to save tenant", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', email: '', phone: '', roomId: '', moveInDate: '', advanceDeposit: '', password: '' });
    setEditingTenant(null);
    setIsOpen(false);
  };

  const handleEdit = (tenant: Tenant) => {
    setEditingTenant(tenant);
    setFormData({
      name: tenant.name || '',
      email: tenant.email || '',
      phone: tenant.phone || '',
      roomId: tenant.roomId || '',
      moveInDate: normalizeDate(tenant.moveInDate),
      advanceDeposit: (tenant.advanceDeposit || 0).toString(),
      password: tenant.password || '',
    });
    setIsOpen(true);
  };

  const handleDelete = (tenant: Tenant) => {
    deleteTenant(tenant.id);
    toast({ title: "Tenant removed successfully" });
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-medium">
        Active
      </Badge>
    ) : (
      <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-medium">
        Inactive
      </Badge>
    );
  };

  const activeCount = tenants.filter(t => t.isActive).length;
  const totalAdvance = tenants.reduce((sum, t) => sum + (t.advanceDeposit || 0), 0);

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
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Tenants</h1>
          <p className="text-muted-foreground mt-1">Manage your tenants</p>
        </div>
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) resetForm(); else setIsOpen(true); }}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-sm">
              <Plus className="h-4 w-4" />
              Add Tenant
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingTenant ? 'Edit Tenant' : 'Add New Tenant'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-5 pt-2">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter full name"
                  required
                  className="h-11"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email (Optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="sample@example.invalid"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => {
                      // Only allow digits, preserve leading zeros
                      const value = e.target.value.replace(/\D/g, '');
                      // Limit to 11 digits for BD numbers
                      if (value.length <= 11) {
                        setFormData(prev => ({ ...prev, phone: value }));
                      }
                    }}
                    placeholder="0167******"
                    required
                    pattern="01[3-9][0-9]{8}"
                    title="Enter valid Bangladeshi mobile number (e.g., 01000000278)"
                    className="h-11"
                  />
                  <p className="text-xs text-muted-foreground">বাংলাদেশী নম্বর - 01 দিয়ে শুরু (e.g., 01000000278)</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="room">Assign Room</Label>
                <Select value={formData.roomId} onValueChange={(value) => setFormData(prev => ({ ...prev, roomId: value === 'none' ? '' : value }))}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select a room" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No room assigned</SelectItem>
                    {roomsForSelect.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.name} - ৳{room.monthlyRent}/month
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="moveIn">Move-in Date</Label>
                  <Input
                    id="moveIn"
                    type="date"
                    value={formData.moveInDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, moveInDate: e.target.value }))}
                    required
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="advance">Advance Deposit (৳)</Label>
                  <Input
                    id="advance"
                    type="number"
                    value={formData.advanceDeposit}
                    onChange={(e) => setFormData(prev => ({ ...prev, advanceDeposit: e.target.value }))}
                    placeholder="e.g., 16000"
                    required
                    className="h-11"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Login Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="text"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Password for tenant login"
                    className="pl-10 h-11"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Set a password so the tenant can login to view their payments</p>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <Button type="button" variant="outline" onClick={resetForm} disabled={isSubmitting}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingTenant ? 'Update' : 'Add'} Tenant
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Stats */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
      >
        <Card className="bg-card border-border/50 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Tenants</p>
                <p className="text-2xl font-bold text-foreground mt-1">{tenants.length}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-emerald-500/5 border-emerald-500/20 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Tenants</p>
                <p className="text-2xl font-bold text-foreground mt-1">{activeCount}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <UserCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-primary/5 border-primary/20 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Advances</p>
                <p className="text-2xl font-bold text-foreground mt-1">৳{totalAdvance.toLocaleString()}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tenants List */}
      {tenants.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No tenants added yet</p>
            <Button variant="outline" className="mt-4" onClick={() => setIsOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> Add First Tenant
            </Button>
          </CardContent>
        </Card>
      ) : (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="space-y-3"
        >
          {tenants.map((tenant, index) => {
            const room = rooms.find(r => r.id === tenant.roomId);
            return (
              <motion.div
                key={tenant.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
              <Card 
                className="group border-border/50 hover:border-primary/30 hover:shadow-md transition-all duration-200 cursor-pointer"
                onClick={() => setSelectedTenant(tenant)}
              >
                <CardContent className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                        {tenant.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-foreground">{tenant.name}</h3>
                          {getStatusBadge(tenant.isActive)}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" /> {tenant.email}
                          </span>
                          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Phone className="h-3.5 w-3.5" /> {tenant.phone}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      <div className="grid grid-cols-3 gap-6 text-sm">
                        <div>
                          <p className="text-muted-foreground">Room</p>
                          <p className="font-medium text-foreground">{room?.name || '—'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Move-in</p>
                          <p className="font-medium text-foreground">
                            {new Date(tenant.moveInDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Advance</p>
                          <p className="font-bold text-foreground">৳{(tenant.advanceDeposit || 0).toLocaleString()}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 gap-1.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTenant(tenant);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 gap-1.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(tenant);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(tenant);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Tenant Details Dialog */}
      {selectedTenant && (
        <TenantDetailsDialog
          tenant={selectedTenant}
          room={rooms.find(r => r.id === selectedTenant.roomId)}
          payments={payments}
          electricityBills={electricityBills}
          open={!!selectedTenant}
          onOpenChange={(open) => !open && setSelectedTenant(null)}
        />
      )}
    </DashboardLayout>
  );
};

export default Tenants;
