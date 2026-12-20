import { ReactNode, useState } from 'react';
import { Menu } from 'lucide-react';
import { motion } from 'framer-motion';
import { Sidebar, SidebarContent } from './Sidebar';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';

interface DashboardLayoutProps {
  children: ReactNode;
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <Sidebar />

      {/* Mobile header */}
      {isMobile && (
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center border-b border-border bg-card px-4"
        >
          <button onClick={() => setOpen(true)} className="p-2 rounded-lg text-muted-foreground hover:bg-accent">
            <Menu className="h-5 w-5" />
          </button>
          <span className="ml-2 text-sm font-bold text-foreground">নমুনা ভবন</span>
        </motion.header>
      )}

      {/* Mobile sheet sidebar */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <VisuallyHidden><SheetTitle>Navigation</SheetTitle></VisuallyHidden>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className={isMobile ? "pt-14 min-h-screen p-4" : "ml-64 min-h-screen p-6"}>
        {children}
      </main>
    </div>
  );
};
