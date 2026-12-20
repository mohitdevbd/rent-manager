import jsPDF from 'jspdf';
import { Payment, Room, Tenant } from '@/types';
import { formatMonthDisplay } from '@/lib/dateUtils';

interface ReceiptData {
  payment: Payment;
  tenant: Tenant;
  room: Room;
}

export const generatePaymentReceipt = ({ payment, tenant, room }: ReceiptData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Header
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('PAYMENT RECEIPT', pageWidth / 2, 25, { align: 'center' });
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // Receipt info
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Receipt No: ${payment.id.slice(0, 8).toUpperCase()}`, 20, 55);
  doc.text(`Date: ${new Date(payment.date).toLocaleDateString('en-GB')}`, pageWidth - 20, 55, { align: 'right' });
  
  // Divider
  doc.setDrawColor(200, 200, 200);
  doc.line(20, 65, pageWidth - 20, 65);
  
  // Tenant Details Section
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Tenant Details', 20, 80);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${tenant.name}`, 20, 90);
  doc.text(`Email: ${tenant.email}`, 20, 98);
  doc.text(`Phone: ${tenant.phone}`, 20, 106);
  doc.text(`Room: ${room.name} (${room.floor})`, 20, 114);
  
  // Payment Details Section
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Details', 20, 134);
  
  // Table header
  doc.setFillColor(240, 240, 240);
  doc.rect(20, 142, pageWidth - 40, 12, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Description', 25, 150);
  doc.text('Period', 85, 150);
  doc.text('Status', 130, 150);
  doc.text('Amount', pageWidth - 25, 150, { align: 'right' });
  
  // Table row
  doc.setFont('helvetica', 'normal');
  const paymentType = payment.type.charAt(0).toUpperCase() + payment.type.slice(1);
  const period = formatMonthDisplay(payment.month, 'long');
  
  doc.text(paymentType, 25, 165);
  doc.text(period, 85, 165);
  doc.text(payment.status.toUpperCase(), 130, 165);
  doc.text(`BDT ${payment.amount.toLocaleString()}`, pageWidth - 25, 165, { align: 'right' });
  
  // Notes
  if (payment.notes) {
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(`Notes: ${payment.notes}`, 25, 178);
    doc.setTextColor(0, 0, 0);
  }
  
  // Total Section
  doc.line(20, 190, pageWidth - 20, 190);
  
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Total Amount:', 20, 205);
  doc.text(`BDT ${payment.amount.toLocaleString()}`, pageWidth - 20, 205, { align: 'right' });
  
  // Footer
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 270, pageWidth, 27, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Thank you for your payment!', pageWidth / 2, 282, { align: 'center' });
  doc.setFontSize(8);
  doc.text(`Generated on ${new Date().toLocaleString()}`, pageWidth / 2, 290, { align: 'center' });
  
  // Download
  const fileName = `receipt_${payment.id.slice(0, 8)}_${payment.month}.pdf`;
  doc.save(fileName);
};
