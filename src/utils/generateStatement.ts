import jsPDF from 'jspdf';
import { Payment, Tenant, Room, ElectricityBill } from '@/types';
import { formatMonthDisplay } from '@/lib/dateUtils';

interface StatementData {
  tenant: Tenant;
  room: Room | undefined;
  payments: Payment[];
  electricityBills: ElectricityBill[];
  periodLabel: string;
  startDate: Date;
  endDate: Date;
}

// Format currency without special characters for PDF compatibility
const formatCurrency = (amount: number): string => {
  return `BDT ${amount.toLocaleString()}`;
};

export const generateTenantStatement = ({
  tenant,
  room,
  payments,
  electricityBills,
  periodLabel,
}: StatementData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Header
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 0, pageWidth, 45, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('TENANT STATEMENT', pageWidth / 2, 22, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(periodLabel, pageWidth / 2, 35, { align: 'center' });
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // Tenant info section
  let yPos = 60;
  
  doc.setFillColor(245, 245, 245);
  doc.rect(15, yPos - 5, pageWidth - 30, 35, 'F');
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Tenant Information', 20, yPos + 5);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Name: ${tenant.name}`, 20, yPos + 15);
  doc.text(`Phone: ${tenant.phone}`, 20, yPos + 23);
  doc.text(`Room: ${room?.name || 'N/A'}`, 120, yPos + 15);
  doc.text(`Advance Deposit: ${formatCurrency(tenant.advanceDeposit || 0)}`, 120, yPos + 23);
  
  yPos += 45;
  
  // Payment Summary
  const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalPaid = payments.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalDue = payments.reduce((sum, p) => sum + p.dueAmount, 0);
  const electricityTotal = electricityBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const electricityPaid = electricityBills.filter(b => b.status === 'paid').reduce((sum, b) => sum + b.totalAmount, 0);
  const electricityDue = electricityTotal - electricityPaid;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary', 20, yPos);
  
  yPos += 10;
  
  // Summary table
  doc.setFillColor(240, 240, 240);
  doc.rect(15, yPos - 3, pageWidth - 30, 10, 'F');
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Category', 20, yPos + 4);
  doc.text('Total', 85, yPos + 4);
  doc.text('Paid', 125, yPos + 4);
  doc.text('Due', 175, yPos + 4, { align: 'right' });
  
  yPos += 15;
  doc.setFont('helvetica', 'normal');
  
  // Rent/Payments row
  doc.text('Rent & Other', 20, yPos);
  doc.text(formatCurrency(totalAmount), 85, yPos);
  doc.text(formatCurrency(totalPaid), 125, yPos);
  doc.text(formatCurrency(totalDue), 175, yPos, { align: 'right' });
  
  yPos += 8;
  
  // Electricity row
  doc.text('Electricity', 20, yPos);
  doc.text(formatCurrency(electricityTotal), 85, yPos);
  doc.text(formatCurrency(electricityPaid), 125, yPos);
  doc.text(formatCurrency(electricityDue), 175, yPos, { align: 'right' });
  
  yPos += 8;
  doc.line(15, yPos, pageWidth - 15, yPos);
  yPos += 7;
  
  // Grand Total
  doc.setFont('helvetica', 'bold');
  doc.text('Grand Total', 20, yPos);
  doc.text(formatCurrency(totalAmount + electricityTotal), 85, yPos);
  doc.text(formatCurrency(totalPaid + electricityPaid), 125, yPos);
  doc.setTextColor(totalDue + electricityDue > 0 ? 220 : 0, totalDue + electricityDue > 0 ? 38 : 150, totalDue + electricityDue > 0 ? 38 : 0);
  doc.text(formatCurrency(totalDue + electricityDue), 175, yPos, { align: 'right' });
  doc.setTextColor(0, 0, 0);
  
  yPos += 20;
  
  // Transactions Table
  if (payments.length > 0) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Payment Transactions', 20, yPos);
    yPos += 10;
    
    // Table header
    doc.setFillColor(240, 240, 240);
    doc.rect(15, yPos - 3, pageWidth - 30, 10, 'F');
    
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Month', 20, yPos + 4);
    doc.text('Type', 50, yPos + 4);
    doc.text('Amount', 80, yPos + 4);
    doc.text('Paid', 105, yPos + 4);
    doc.text('Due', 130, yPos + 4);
    doc.text('Paid Date', 152, yPos + 4);
    doc.text('Status', 185, yPos + 4);
    
    yPos += 12;
    doc.setFont('helvetica', 'normal');
    
    const sortedPayments = [...payments].sort((a, b) => a.month.localeCompare(b.month));
    
    for (const payment of sortedPayments) {
      if (yPos > 260) {
        doc.addPage();
        yPos = 20;
      }
      
      const paymentMonth = formatMonthDisplay(payment.month, 'short');
      const paidDate = payment.paidAmount > 0 
        ? new Date(payment.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
        : '-';
      
      doc.text(paymentMonth, 20, yPos);
      doc.text(payment.type.replace('_', ' ').charAt(0).toUpperCase() + payment.type.replace('_', ' ').slice(1), 50, yPos);
      doc.text(formatCurrency(payment.amount), 80, yPos);
      doc.text(formatCurrency(payment.paidAmount), 105, yPos);
      doc.text(formatCurrency(payment.dueAmount), 130, yPos);
      doc.text(paidDate, 152, yPos);
      
      // Status with color
      const statusColors: Record<string, [number, number, number]> = {
        paid: [34, 197, 94],
        partial: [59, 130, 246],
        pending: [234, 179, 8],
        overdue: [239, 68, 68],
      };
      const [r, g, b] = statusColors[payment.status] || [100, 100, 100];
      doc.setTextColor(r, g, b);
      doc.text(payment.status.toUpperCase(), 185, yPos);
      doc.setTextColor(0, 0, 0);
      
      yPos += 7;
    }
  }

  // Quick Pay Allocation Details - parsed from notes [QP:date:totalCash:allocated]
  const qpPattern = /\[QP:(\d{4}-\d{2}-\d{2}):(\d+):(\d+)\]/g;
  
  interface QpEntry {
    date: string;
    totalCash: number;
    allocated: number;
    month: string;
    type: string;
    resultPaid: number;
    resultDue: number;
    resultStatus: string;
  }
  
  const qpEntries: QpEntry[] = [];
  
  for (const p of payments) {
    if (!p.notes) continue;
    let match;
    const regex = new RegExp(qpPattern.source, 'g');
    while ((match = regex.exec(p.notes)) !== null) {
      qpEntries.push({
        date: match[1],
        totalCash: Number(match[2]),
        allocated: Number(match[3]),
        month: p.month,
        type: p.type,
        resultPaid: p.paidAmount,
        resultDue: p.dueAmount,
        resultStatus: p.status,
      });
    }
  }
  
  if (qpEntries.length > 0) {
    yPos += 15;
    
    if (yPos > 230) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Quick Pay Allocation Details', 20, yPos);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('Shows exact cash received and how it was allocated to monthly dues', 20, yPos + 8);
    doc.setTextColor(0, 0, 0);
    yPos += 16;
    
    // Group by date+totalCash (each Quick Pay transaction)
    const byTransaction: Record<string, QpEntry[]> = {};
    for (const e of qpEntries) {
      const key = `${e.date}_${e.totalCash}`;
      if (!byTransaction[key]) byTransaction[key] = [];
      byTransaction[key].push(e);
    }
    
    const sortedKeys = Object.keys(byTransaction).sort();
    
    for (const key of sortedKeys) {
      if (yPos > 245) {
        doc.addPage();
        yPos = 20;
      }
      
      const entries = byTransaction[key];
      const txDate = entries[0].date;
      const txCash = entries[0].totalCash;
      const formattedDate = new Date(txDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
      
      // Transaction header - date + cash received
      doc.setFillColor(220, 235, 255);
      doc.rect(15, yPos - 4, pageWidth - 30, 14, 'F');
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(formattedDate, 20, yPos + 2);
      doc.setTextColor(34, 120, 50);
      doc.setFontSize(11);
      doc.text(`Cash Received: ${formatCurrency(txCash)}`, 20, yPos + 9);
      doc.setTextColor(0, 0, 0);
      yPos += 17;
      
      // Allocation rows header
      doc.setFillColor(245, 245, 245);
      doc.rect(15, yPos - 3, pageWidth - 30, 9, 'F');
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.text('Allocated To', 20, yPos + 3);
      doc.text('Type', 60, yPos + 3);
      doc.text('Allocated', 95, yPos + 3);
      doc.text('Total Paid', 128, yPos + 3);
      doc.text('Due Left', 155, yPos + 3);
      doc.text('Status', 185, yPos + 3);
      yPos += 11;
      
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      
      let totalAllocated = 0;
      for (const e of entries.sort((a, b) => a.month.localeCompare(b.month))) {
        if (yPos > 260) {
          doc.addPage();
          yPos = 20;
        }
        
        const monthLabel = formatMonthDisplay(e.month, 'short');
        const typeLabel = e.type.replace('_', ' ').charAt(0).toUpperCase() + e.type.replace('_', ' ').slice(1);
        totalAllocated += e.allocated;
        
        doc.text(monthLabel, 20, yPos);
        doc.text(typeLabel, 60, yPos);
        doc.setFont('helvetica', 'bold');
        doc.text(formatCurrency(e.allocated), 95, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(formatCurrency(e.resultPaid), 128, yPos);
        doc.text(formatCurrency(e.resultDue), 155, yPos);
        
        const statusColors: Record<string, [number, number, number]> = {
          paid: [34, 197, 94],
          partial: [59, 130, 246],
          pending: [234, 179, 8],
          overdue: [239, 68, 68],
        };
        const [r, g, b] = statusColors[e.resultStatus] || [100, 100, 100];
        doc.setTextColor(r, g, b);
        doc.text(e.resultStatus.toUpperCase(), 185, yPos);
        doc.setTextColor(0, 0, 0);
        
        yPos += 7;
      }
      
      // Summary line
      doc.line(15, yPos, pageWidth - 15, yPos);
      yPos += 5;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`Total Allocated: ${formatCurrency(totalAllocated)}`, 20, yPos);
      const unallocated = txCash - totalAllocated;
      if (unallocated > 0) {
        doc.setTextColor(234, 179, 8);
        doc.text(`Unallocated: ${formatCurrency(unallocated)}`, 120, yPos);
        doc.setTextColor(0, 0, 0);
      }
      yPos += 10;
    }
  }
  
  // Electricity Bills
  if (electricityBills.length > 0) {
    yPos += 10;
    
    if (yPos > 240) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Electricity Bills', 20, yPos);
    yPos += 10;
    
    // Table header
    doc.setFillColor(240, 240, 240);
    doc.rect(15, yPos - 3, pageWidth - 30, 10, 'F');
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('Month', 20, yPos + 4);
    doc.text('Units', 55, yPos + 4);
    doc.text('Rate', 85, yPos + 4);
    doc.text('Amount', 120, yPos + 4);
    doc.text('Status', 160, yPos + 4);
    
    yPos += 12;
    doc.setFont('helvetica', 'normal');
    
    const sortedBills = [...electricityBills].sort((a, b) => new Date(b.month).getTime() - new Date(a.month).getTime());
    
    for (const bill of sortedBills) {
      if (yPos > 260) {
        doc.addPage();
        yPos = 20;
      }
      
      const billMonth = new Date(bill.month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      
      doc.text(billMonth, 20, yPos);
      doc.text(`${bill.unitsConsumed}`, 55, yPos);
      doc.text(`${bill.ratePerUnit}/unit`, 85, yPos);
      doc.text(formatCurrency(bill.totalAmount), 120, yPos);
      
      // Status with color
      const statusColors: Record<string, [number, number, number]> = {
        paid: [34, 197, 94],
        pending: [234, 179, 8],
        overdue: [239, 68, 68],
      };
      const [r, g, b] = statusColors[bill.status] || [100, 100, 100];
      doc.setTextColor(r, g, b);
      doc.text(bill.status.toUpperCase(), 160, yPos);
      doc.setTextColor(0, 0, 0);
      
      yPos += 7;
    }
  }
  
  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 280, pageWidth, 17, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated on ${new Date().toLocaleString()}`, pageWidth / 2, 289, { align: 'center' });
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 15, 289, { align: 'right' });
  }
  
  // Download
  const fileName = `statement_${tenant.name.replace(/\s+/g, '_')}_${periodLabel.replace(/\s+/g, '_')}.pdf`;
  doc.save(fileName);
};
