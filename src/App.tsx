import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AppProvider, useApp } from "./contexts/AppContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Dashboard from "./pages/owner/Dashboard";
import Rooms from "./pages/owner/Rooms";
import Tenants from "./pages/owner/Tenants";
import Payments from "./pages/owner/Payments";
import Electricity from "./pages/owner/Electricity";
import TenantDashboard from "./pages/tenant/TenantDashboard";
import TenantPayments from "./pages/tenant/TenantPayments";
import TenantElectricity from "./pages/tenant/TenantElectricity";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children, allowedRole }: { children: React.ReactNode; allowedRole: 'owner' | 'tenant' }) => {
  const { userRole } = useApp();
  
  if (!userRole) {
    return <Navigate to="/login" replace />;
  }
  
  if (userRole !== allowedRole) {
    return <Navigate to={userRole === 'owner' ? '/dashboard' : '/tenant/dashboard'} replace />;
  }
  
  return <>{children}</>;
};

const AppRoutes = () => {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Index />} />
        <Route path="/login" element={<Login />} />
        
        {/* Owner routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute allowedRole="owner"><Dashboard /></ProtectedRoute>
        } />
        <Route path="/rooms" element={
          <ProtectedRoute allowedRole="owner"><Rooms /></ProtectedRoute>
        } />
        <Route path="/tenants" element={
          <ProtectedRoute allowedRole="owner"><Tenants /></ProtectedRoute>
        } />
        <Route path="/payments" element={
          <ProtectedRoute allowedRole="owner"><Payments /></ProtectedRoute>
        } />
        <Route path="/electricity" element={
          <ProtectedRoute allowedRole="owner"><Electricity /></ProtectedRoute>
        } />
        
        {/* Tenant routes */}
        <Route path="/tenant/dashboard" element={
          <ProtectedRoute allowedRole="tenant"><TenantDashboard /></ProtectedRoute>
        } />
        <Route path="/tenant/payments" element={
          <ProtectedRoute allowedRole="tenant"><TenantPayments /></ProtectedRoute>
        } />
        <Route path="/tenant/electricity" element={
          <ProtectedRoute allowedRole="tenant"><TenantElectricity /></ProtectedRoute>
        } />
        
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <LanguageProvider>
        <AppProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AppProvider>
      </LanguageProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
