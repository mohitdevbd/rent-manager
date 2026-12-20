import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  DoorOpen, 
  Users, 
  CreditCard, 
  Zap,
  LogOut,
  Receipt
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const ownerNavItems = [
  { icon: LayoutDashboard, labelKey: 'dashboard', path: '/dashboard' },
  { icon: DoorOpen, labelKey: 'rooms', path: '/rooms' },
  { icon: Users, labelKey: 'tenants', path: '/tenants' },
  { icon: CreditCard, labelKey: 'payments', path: '/payments' },
  { icon: Zap, labelKey: 'electricity', path: '/electricity' },
];

const tenantNavItems = [
  { icon: LayoutDashboard, labelKey: 'dashboard', path: '/tenant/dashboard' },
  { icon: Receipt, labelKey: 'payments', path: '/tenant/payments' },
  { icon: Zap, labelKey: 'electricity', path: '/tenant/electricity' },
];

interface SidebarContentProps {
  onNavigate?: () => void;
}

export const SidebarContent = ({ onNavigate }: SidebarContentProps) => {
  const location = useLocation();
  const { userRole, setUserRole, setCurrentTenantId } = useApp();
  const { t, language } = useLanguage();
  
  const navItems = userRole === 'owner' ? ownerNavItems : tenantNavItems;

  const handleLogout = () => {
    setUserRole(null);
    setCurrentTenantId(null);
  };

  const fontClass = language === 'bn' ? 'font-[\'Hind_Siliguri\']' : '';

  return (
    <div className={cn("flex h-full flex-col", fontClass)}>
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex h-16 items-center justify-between border-b border-border px-4"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary shadow-md">
            <DoorOpen className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold text-foreground leading-tight">নমুনা ভবন</span>
            <span className="text-xs text-primary font-medium leading-tight">Rent Management</span>
          </div>
        </div>
        <LanguageSwitcher />
      </motion.div>
      
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item, index) => {
          const isActive = location.pathname === item.path;
          return (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <NavLink
                to={item.path}
                onClick={onNavigate}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive 
                    ? "text-primary-foreground" 
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-lg bg-primary"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <item.icon className="h-5 w-5" />
                  {t(item.labelKey)}
                </span>
              </NavLink>
            </motion.div>
          );
        })}
      </nav>
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="border-t border-border p-3"
      >
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-5 w-5" />
          {t('logout')}
        </motion.button>
      </motion.div>
    </div>
  );
};

export const Sidebar = () => {
  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-card border-r border-border hidden md:block">
      <SidebarContent />
    </aside>
  );
};
