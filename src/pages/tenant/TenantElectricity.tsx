import { Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ElectricityBill } from '@/types';

const TenantElectricity = () => {
  const { rooms, electricityBills, currentTenantId } = useApp();
  const { t } = useLanguage();

  const myBills = electricityBills.filter(b => b.tenantId === currentTenantId);

  const columns = [
    {
      key: 'month',
      header: t('billingMonth'),
      render: (bill: ElectricityBill) => (
        <span className="font-medium text-foreground">
          {new Date(bill.month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </span>
      ),
    },
    {
      key: 'room',
      header: t('room'),
      render: (bill: ElectricityBill) => {
        const room = rooms.find(r => r.id === bill.roomId);
        return <span className="text-muted-foreground">{room?.name || '-'}</span>;
      },
    },
    {
      key: 'reading',
      header: t('meterReading'),
      render: (bill: ElectricityBill) => (
        <div className="text-sm">
          <p className="text-muted-foreground">{t('previousReading')}: {bill.previousReading}</p>
          <p className="text-foreground">{t('currentReading')}: {bill.currentReading}</p>
        </div>
      ),
    },
    {
      key: 'units',
      header: t('unitsUsed'),
      render: (bill: ElectricityBill) => (
        <div className="flex items-center gap-1">
          <Zap className="h-4 w-4 text-amber-500" />
          <span className="font-semibold text-foreground">{bill.unitsConsumed}</span>
        </div>
      ),
    },
    {
      key: 'rate',
      header: t('rate'),
      render: (bill: ElectricityBill) => (
        <span className="text-muted-foreground">৳{bill.ratePerUnit}/{t('units')}</span>
      ),
    },
    {
      key: 'amount',
      header: t('totalAmount'),
      render: (bill: ElectricityBill) => (
        <span className="font-semibold text-foreground">৳{bill.totalAmount.toLocaleString()}</span>
      ),
    },
    {
      key: 'due',
      header: t('dueDate'),
      render: (bill: ElectricityBill) => (
        <span className="text-muted-foreground">
          {new Date(bill.dueDate).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('status'),
      render: (bill: ElectricityBill) => <StatusBadge status={bill.status} />,
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader 
        title={t('electricityBills')} 
        description={t('viewElectricityBills')}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <DataTable 
          columns={columns} 
          data={myBills} 
          emptyMessage={t('noElectricityBillsAvailable')} 
        />
      </motion.div>
    </DashboardLayout>
  );
};

export default TenantElectricity;
