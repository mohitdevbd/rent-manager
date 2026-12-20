import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'en' | 'bn';

const LANGUAGE_STORAGE_KEY = 'sample_rentflow_language';

interface Translations {
  [key: string]: {
    en: string;
    bn: string;
  };
}

const translations: Translations = {
  // Common
  loading: { en: 'Loading...', bn: 'লোড হচ্ছে...' },
  cancel: { en: 'Cancel', bn: 'বাতিল' },
  save: { en: 'Save', bn: 'সংরক্ষণ' },
  delete: { en: 'Delete', bn: 'মুছুন' },
  edit: { en: 'Edit', bn: 'সম্পাদনা' },
  add: { en: 'Add', bn: 'যোগ করুন' },
  update: { en: 'Update', bn: 'আপডেট' },
  actions: { en: 'Actions', bn: 'কার্যক্রম' },
  status: { en: 'Status', bn: 'অবস্থা' },
  notes: { en: 'Notes', bn: 'মন্তব্য' },
  
  // Auth
  login: { en: 'Login', bn: 'লগইন' },
  loginAsOwner: { en: 'Login as Owner', bn: 'মালিক হিসেবে লগইন' },
  loginAsTenant: { en: 'Login as Tenant', bn: 'ভাড়াটে হিসেবে লগইন' },
  selectTenant: { en: 'Select Tenant', bn: 'ভাড়াটে নির্বাচন করুন' },
  logout: { en: 'Logout', bn: 'লগআউট' },
  
  // Navigation
  dashboard: { en: 'Dashboard', bn: 'ড্যাশবোর্ড' },
  rooms: { en: 'Rooms', bn: 'কক্ষসমূহ' },
  tenants: { en: 'Tenants', bn: 'ভাড়াটেগণ' },
  payments: { en: 'Payments', bn: 'পেমেন্ট' },
  electricity: { en: 'Electricity', bn: 'বিদ্যুৎ' },
  electricityBills: { en: 'Electricity Bills', bn: 'বিদ্যুৎ বিল' },
  
  // Dashboard
  overview: { en: 'Overview of your property management', bn: 'আপনার সম্পত্তি ব্যবস্থাপনার সংক্ষিপ্ত বিবরণ' },
  totalRooms: { en: 'Total Rooms', bn: 'মোট কক্ষ' },
  occupiedRooms: { en: 'Occupied Rooms', bn: 'দখলকৃত কক্ষ' },
  monthlyRevenue: { en: 'Monthly Revenue', bn: 'মাসিক আয়' },
  pendingDues: { en: 'Pending Dues', bn: 'বকেয়া বিল' },
  recentPayments: { en: 'Recent Payments', bn: 'সাম্প্রতিক পেমেন্ট' },
  pendingElectricityBills: { en: 'Pending Electricity Bills', bn: 'বকেয়া বিদ্যুৎ বিল' },
  noPendingBills: { en: 'No pending bills', bn: 'কোন বকেয়া বিল নেই' },
  sendReminders: { en: 'Send Reminders', bn: 'রিমাইন্ডার পাঠান' },
  
  // Rooms
  manageRooms: { en: 'Manage your property rooms', bn: 'আপনার সম্পত্তির কক্ষ পরিচালনা করুন' },
  addRoom: { en: 'Add Room', bn: 'কক্ষ যোগ করুন' },
  editRoom: { en: 'Edit Room', bn: 'কক্ষ সম্পাদনা' },
  addNewRoom: { en: 'Add New Room', bn: 'নতুন কক্ষ যোগ করুন' },
  roomName: { en: 'Room Name', bn: 'কক্ষের নাম' },
  floor: { en: 'Floor', bn: 'তলা' },
  monthlyRent: { en: 'Monthly Rent', bn: 'মাসিক ভাড়া' },
  available: { en: 'Available', bn: 'খালি' },
  occupied: { en: 'Occupied', bn: 'দখলকৃত' },
  noRoomsAdded: { en: 'No rooms added yet', bn: 'এখনো কোন কক্ষ যোগ করা হয়নি' },
  
  // Tenants
  manageTenants: { en: 'Manage your tenants', bn: 'আপনার ভাড়াটেদের পরিচালনা করুন' },
  addTenant: { en: 'Add Tenant', bn: 'ভাড়াটে যোগ করুন' },
  editTenant: { en: 'Edit Tenant', bn: 'ভাড়াটে সম্পাদনা' },
  addNewTenant: { en: 'Add New Tenant', bn: 'নতুন ভাড়াটে যোগ করুন' },
  fullName: { en: 'Full Name', bn: 'পুরো নাম' },
  email: { en: 'Email', bn: 'ইমেইল' },
  phone: { en: 'Phone', bn: 'ফোন' },
  assignRoom: { en: 'Assign Room', bn: 'কক্ষ বরাদ্দ করুন' },
  selectRoom: { en: 'Select a room', bn: 'একটি কক্ষ নির্বাচন করুন' },
  moveInDate: { en: 'Move-in Date', bn: 'প্রবেশের তারিখ' },
  advanceDeposit: { en: 'Advance Deposit', bn: 'অগ্রিম জমা' },
  advancePaid: { en: 'Advance Paid', bn: 'অগ্রিম প্রদত্ত' },
  active: { en: 'Active', bn: 'সক্রিয়' },
  inactive: { en: 'Inactive', bn: 'নিষ্ক্রিয়' },
  noTenantsAdded: { en: 'No tenants added yet', bn: 'এখনো কোন ভাড়াটে যোগ করা হয়নি' },
  
  // Payments
  trackPayments: { en: 'Track rent and other payments', bn: 'ভাড়া এবং অন্যান্য পেমেন্ট ট্র্যাক করুন' },
  recordPayment: { en: 'Record Payment', bn: 'পেমেন্ট রেকর্ড' },
  recordNewPayment: { en: 'Record New Payment', bn: 'নতুন পেমেন্ট রেকর্ড করুন' },
  generateRent: { en: 'Generate Rent', bn: 'ভাড়া তৈরি করুন' },
  generateMonthlyRent: { en: 'Generate Monthly Rent', bn: 'মাসিক ভাড়া তৈরি করুন' },
  generateRentDesc: { en: 'This will create pending rent payments for all active tenants who don\'t already have rent for the selected month.', bn: 'এটি নির্বাচিত মাসের জন্য সমস্ত সক্রিয় ভাড়াটেদের জন্য বকেয়া ভাড়া পেমেন্ট তৈরি করবে।' },
  generate: { en: 'Generate', bn: 'তৈরি করুন' },
  paymentType: { en: 'Payment Type', bn: 'পেমেন্টের ধরন' },
  amount: { en: 'Amount', bn: 'পরিমাণ' },
  forMonth: { en: 'For Month', bn: 'মাসের জন্য' },
  paymentDate: { en: 'Payment Date', bn: 'পেমেন্টের তারিখ' },
  month: { en: 'Month', bn: 'মাস' },
  rent: { en: 'Rent', bn: 'ভাড়া' },
  advance: { en: 'Advance', bn: 'অগ্রিম' },
  other: { en: 'Other', bn: 'অন্যান্য' },
  paid: { en: 'Paid', bn: 'প্রদত্ত' },
  pending: { en: 'Pending', bn: 'বকেয়া' },
  overdue: { en: 'Overdue', bn: 'মেয়াদোত্তীর্ণ' },
  all: { en: 'All', bn: 'সব' },
  markPaid: { en: 'Mark Paid', bn: 'প্রদত্ত হিসেবে চিহ্নিত করুন' },
  noPaymentsRecorded: { en: 'No payments recorded', bn: 'কোন পেমেন্ট রেকর্ড করা হয়নি' },
  downloadReceipt: { en: 'Download Receipt', bn: 'রসিদ ডাউনলোড করুন' },
  
  // Electricity
  manageElectricity: { en: 'Manage electricity meter readings and bills', bn: 'বিদ্যুৎ মিটার রিডিং এবং বিল পরিচালনা করুন' },
  addBill: { en: 'Add Bill', bn: 'বিল যোগ করুন' },
  addElectricityBill: { en: 'Add Electricity Bill', bn: 'বিদ্যুৎ বিল যোগ করুন' },
  room: { en: 'Room', bn: 'কক্ষ' },
  roomTenant: { en: 'Room / Tenant', bn: 'কক্ষ / ভাড়াটে' },
  billingMonth: { en: 'Billing Month', bn: 'বিলিং মাস' },
  meterReading: { en: 'Meter Reading', bn: 'মিটার রিডিং' },
  previousReading: { en: 'Previous Reading', bn: 'পূর্ববর্তী রিডিং' },
  currentReading: { en: 'Current Reading', bn: 'বর্তমান রিডিং' },
  unitsConsumed: { en: 'Units Consumed', bn: 'ব্যবহৃত ইউনিট' },
  units: { en: 'Units', bn: 'ইউনিট' },
  unitsUsed: { en: 'Units Used', bn: 'ব্যবহৃত ইউনিট' },
  ratePerUnit: { en: 'Rate per unit', bn: 'প্রতি ইউনিট দর' },
  rate: { en: 'Rate', bn: 'দর' },
  totalAmount: { en: 'Total Amount', bn: 'মোট পরিমাণ' },
  dueDate: { en: 'Due Date', bn: 'শেষ তারিখ' },
  noElectricityBills: { en: 'No electricity bills recorded', bn: 'কোন বিদ্যুৎ বিল রেকর্ড করা হয়নি' },
  
  // Tenant Dashboard
  welcome: { en: 'Welcome', bn: 'স্বাগতম' },
  viewRentalInfo: { en: 'View your rental information and payment history', bn: 'আপনার ভাড়ার তথ্য এবং পেমেন্ট ইতিহাস দেখুন' },
  yourRoom: { en: 'Your Room', bn: 'আপনার কক্ষ' },
  notAssigned: { en: 'Not assigned', bn: 'বরাদ্দ করা হয়নি' },
  advanceBalance: { en: 'Advance Balance', bn: 'অগ্রিম ব্যালেন্স' },
  totalDue: { en: 'Total Due', bn: 'মোট বকেয়া' },
  pendingDuesSection: { en: 'Pending Dues', bn: 'বকেয়া বিল' },
  allClear: { en: 'All clear!', bn: 'সব পরিষ্কার!' },
  noPendingDues: { en: 'You have no pending dues', bn: 'আপনার কোন বকেয়া বিল নেই' },
  noPaymentHistory: { en: 'No payment history', bn: 'কোন পেমেন্ট ইতিহাস নেই' },
  
  // Tenant Payments
  paymentHistory: { en: 'Payment History', bn: 'পেমেন্ট ইতিহাস' },
  viewAllPayments: { en: 'View all your rent and other payments', bn: 'আপনার সমস্ত ভাড়া এবং অন্যান্য পেমেন্ট দেখুন' },
  noPaymentHistoryAvailable: { en: 'No payment history available', bn: 'কোন পেমেন্ট ইতিহাস পাওয়া যায়নি' },
  
  // Tenant Electricity
  viewElectricityBills: { en: 'View your electricity usage and bills', bn: 'আপনার বিদ্যুৎ ব্যবহার এবং বিল দেখুন' },
  noElectricityBillsAvailable: { en: 'No electricity bills available', bn: 'কোন বিদ্যুৎ বিল পাওয়া যায়নি' },
  
  // Tenant not found
  tenantNotFound: { en: 'Tenant not found', bn: 'ভাড়াটে পাওয়া যায়নি' },
  
  // Property management
  propertyManagement: { en: 'Property Management', bn: 'সম্পত্তি ব্যবস্থাপনা' },
  
  // Toasts/Messages
  roomAddedSuccess: { en: 'Room added successfully', bn: 'কক্ষ সফলভাবে যোগ করা হয়েছে' },
  roomUpdatedSuccess: { en: 'Room updated successfully', bn: 'কক্ষ সফলভাবে আপডেট করা হয়েছে' },
  roomDeletedSuccess: { en: 'Room deleted successfully', bn: 'কক্ষ সফলভাবে মুছে ফেলা হয়েছে' },
  cannotDeleteRoom: { en: 'Cannot delete room', bn: 'কক্ষ মুছে ফেলা যাচ্ছে না' },
  removeTenantFirst: { en: 'Please remove the tenant first.', bn: 'অনুগ্রহ করে প্রথমে ভাড়াটে সরান।' },
  tenantAddedSuccess: { en: 'Tenant added successfully', bn: 'ভাড়াটে সফলভাবে যোগ করা হয়েছে' },
  tenantUpdatedSuccess: { en: 'Tenant updated successfully', bn: 'ভাড়াটে সফলভাবে আপডেট করা হয়েছে' },
  tenantRemovedSuccess: { en: 'Tenant removed successfully', bn: 'ভাড়াটে সফলভাবে সরানো হয়েছে' },
  paymentRecordedSuccess: { en: 'Payment recorded successfully', bn: 'পেমেন্ট সফলভাবে রেকর্ড করা হয়েছে' },
  paymentMarkedPaid: { en: 'Payment marked as paid', bn: 'পেমেন্ট প্রদত্ত হিসেবে চিহ্নিত করা হয়েছে' },
  billAddedSuccess: { en: 'Electricity bill added successfully', bn: 'বিদ্যুৎ বিল সফলভাবে যোগ করা হয়েছে' },
  billMarkedPaid: { en: 'Bill marked as paid', bn: 'বিল প্রদত্ত হিসেবে চিহ্নিত করা হয়েছে' },
  rentGenerated: { en: 'Rent Generated', bn: 'ভাড়া তৈরি হয়েছে' },
  alreadyGenerated: { en: 'Already Generated', bn: 'ইতিমধ্যে তৈরি হয়েছে' },
  noActiveTenants: { en: 'No Active Tenants', bn: 'কোন সক্রিয় ভাড়াটে নেই' },
  noActiveTenantsDesc: { en: 'There are no active tenants with assigned rooms.', bn: 'বরাদ্দকৃত কক্ষ সহ কোন সক্রিয় ভাড়াটে নেই।' },
  remindersSent: { en: 'Reminders Sent', bn: 'রিমাইন্ডার পাঠানো হয়েছে' },
  failedToSend: { en: 'Failed to Send', bn: 'পাঠাতে ব্যর্থ' },

  // Landing Page
  landingHeroTitle: { en: 'Smart Rent Management', bn: 'স্মার্ট ভাড়া ব্যবস্থাপনা' },
  landingHeroSubtitle: { en: 'Effortlessly manage your property, tenants, payments, and utility bills — all in one place.', bn: 'আপনার সম্পত্তি, ভাড়াটে, পেমেন্ট এবং ইউটিলিটি বিল সহজেই পরিচালনা করুন — সবকিছু এক জায়গায়।' },
  landingGetStarted: { en: 'Get Started', bn: 'শুরু করুন' },
  landingLearnMore: { en: 'Learn More', bn: 'আরও জানুন' },
  landingFeatureRooms: { en: 'Room Management', bn: 'কক্ষ ব্যবস্থাপনা' },
  landingFeatureRoomsDesc: { en: 'Add, edit, and track all your rooms with real-time occupancy status.', bn: 'রিয়েল-টাইম দখলের অবস্থা সহ আপনার সমস্ত কক্ষ যোগ, সম্পাদনা এবং ট্র্যাক করুন।' },
  landingFeatureTenants: { en: 'Tenant Profiles', bn: 'ভাড়াটে প্রোফাইল' },
  landingFeatureTenantsDesc: { en: 'Complete tenant records with contact info, advance deposits, and room assignments.', bn: 'যোগাযোগের তথ্য, অগ্রিম জমা এবং কক্ষ বরাদ্দ সহ সম্পূর্ণ ভাড়াটে রেকর্ড।' },
  landingFeaturePayments: { en: 'Payment Tracking', bn: 'পেমেন্ট ট্র্যাকিং' },
  landingFeaturePaymentsDesc: { en: 'Auto-generate monthly rent, record payments, and download PDF receipts instantly.', bn: 'স্বয়ংক্রিয়ভাবে মাসিক ভাড়া তৈরি করুন, পেমেন্ট রেকর্ড করুন এবং তাৎক্ষণিকভাবে PDF রসিদ ডাউনলোড করুন।' },
  landingFeatureElectricity: { en: 'Electricity Billing', bn: 'বিদ্যুৎ বিলিং' },
  landingFeatureElectricityDesc: { en: 'Meter reading tracking with automatic bill calculation based on unit consumption.', bn: 'ইউনিট ব্যবহারের উপর ভিত্তি করে স্বয়ংক্রিয় বিল গণনা সহ মিটার রিডিং ট্র্যাকিং।' },
  landingFeatureBilingual: { en: 'Bilingual Support', bn: 'দ্বিভাষিক সাপোর্ট' },
  landingFeatureBilingualDesc: { en: 'Full English and Bangla language support for all users across the app.', bn: 'অ্যাপ জুড়ে সমস্ত ব্যবহারকারীদের জন্য সম্পূর্ণ ইংরেজি এবং বাংলা ভাষা সাপোর্ট।' },
  landingFeatureTenantPortal: { en: 'Tenant Portal', bn: 'ভাড়াটে পোর্টাল' },
  landingFeatureTenantPortalDesc: { en: 'Tenants can log in to view their dues, payment history, and electricity bills.', bn: 'ভাড়াটেরা তাদের বকেয়া, পেমেন্ট ইতিহাস এবং বিদ্যুৎ বিল দেখতে লগইন করতে পারেন।' },
  landingCtaTitle: { en: 'Ready to simplify your rent management?', bn: 'আপনার ভাড়া ব্যবস্থাপনা সহজ করতে প্রস্তুত?' },
  landingCtaSubtitle: { en: 'Join property owners who trust Residence Manager for hassle-free rental management.', bn: 'ঝামেলামুক্ত ভাড়া ব্যবস্থাপনার জন্য নমুনা ভবনতে বিশ্বাস রাখুন।' },
  landingFooter: { en: '© 2025 Residence Manager. All rights reserved.', bn: '© ২০২৫ নমুনা ভবন। সর্বস্বত্ব সংরক্ষিত।' },
  landingOwner: { en: 'For Property Owners', bn: 'সম্পত্তির মালিকদের জন্য' },
  landingTenant: { en: 'For Tenants', bn: 'ভাড়াটেদের জন্য' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const loadLanguageFromStorage = (): Language => {
  try {
    const stored = localStorage.getItem('portfolio-sample:'+LANGUAGE_STORAGE_KEY);
    if (stored === 'en' || stored === 'bn') {
      return stored;
    }
  } catch (error) {
    console.error('Failed to load language from storage:', error);
  }
  return 'en';
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(loadLanguageFromStorage);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('portfolio-sample:'+LANGUAGE_STORAGE_KEY, lang);
    } catch (error) {
      console.error('Failed to save language to storage:', error);
    }
  };

  const t = (key: string): string => {
    const translation = translations[key];
    if (!translation) {
      console.warn(`Translation missing for key: ${key}`);
      return key;
    }
    return translation[language];
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

const fallbackContext: LanguageContextType = {
  language: 'en',
  setLanguage: () => {},
  t: (key: string) => {
    const translation = translations[key];
    return translation ? translation.en : key;
  },
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  return context ?? fallbackContext;
};
