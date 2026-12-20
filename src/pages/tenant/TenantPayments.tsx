import { Download } from 'lucide-react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Payment } from '@/types';
import { generatePaymentReceipt } from '@/utils/generateReceipt';
import { formatMonthDisplay } from '@/lib/dateUtils';

const TenantPayments = () => {
  const { rooms, tenants, payments, currentTenantId } = useApp();
  const { t } = useLanguage();

  const tenant = tenants.find(t => t.id === currentTenantId);
  const myPayments = payments.filter(p => p.tenantId === currentTenantId);

  const columns = [
    {
      key: 'type',
      header: t('paymentType'),
      render: (payment: Payment) => (
        <span className="font-medium capitalize text-foreground">{t(payment.type)}</span>
      ),
    },
    {
      key: 'room',
      header: t('room'),
      render: (payment: Payment) => {
        const room = rooms.find(r => r.id === payment.roomId);
        return <span className="text-muted-foreground">{room?.name || '-'}</span>;
      },
    },
    {
      key: 'amount',
      header: t('amount'),
      render: (payment: Payment) => (
        <div>
          <span className="font-semibold text-foreground">৳{payment.amount.toLocaleString()}</span>
          {payment.status === 'partial' && (
            <p className="text-xs text-blue-600 dark:text-blue-400">
              {t('paid')}: ৳{payment.paidAmount.toLocaleString()} | {t('pending')}: ৳{payment.dueAmount.toLocaleString()}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'month',
      header: t('forMonth'),
      render: (payment: Payment) => (
        <span className="text-muted-foreground">
          {formatMonthDisplay(payment.month, 'long')}
        </span>
      ),
    },
    {
      key: 'date',
      header: t('paymentDate'),
      render: (payment: Payment) => (
        <span className="text-muted-foreground">
          {new Date(payment.date).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('status'),
      render: (payment: Payment) => <StatusBadge status={payment.status} />,
    },
    {
      key: 'notes',
      header: t('notes'),
      render: (payment: Payment) => (
        <span className="text-muted-foreground text-sm">{payment.notes || '-'}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (payment: Payment) => {
        const room = rooms.find(r => r.id === payment.roomId);
        if (!tenant || !room) return null;
        return (
          <Button 
            size="sm" 
            variant="ghost" 
            onClick={() => generatePaymentReceipt({ payment, tenant, room })}
            title={t('downloadReceipt')}
          >
            <Download className="h-4 w-4" />
          </Button>
        );
      },
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader 
        title={t('paymentHistory')} 
        description={t('viewAllPayments')}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <DataTable 
          columns={columns} 
          data={myPayments} 
          emptyMessage={t('noPaymentHistoryAvailable')} 
        />
      </motion.div>
    </DashboardLayout>
  );
};

export default TenantPayments;
