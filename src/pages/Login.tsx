/**
 * Login Page - Secure Version
 * 
 * SECURITY CHANGES:
 * 1. All authentication done via secure edge function
 * 2. No hardcoded passwords in frontend
 * 3. Input validation with Zod
 * 4. No direct API calls to Apps Script
 * 5. Session tokens stored in memory only (not localStorage)
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DoorOpen, User, Shield, Phone, Lock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { loginAsOwner, loginAsTenant } from '@/lib/auth';
import { ownerLoginSchema, tenantLoginSchema } from '@/lib/validation';

const Login = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [loginType, setLoginType] = useState<'owner' | 'tenant' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Owner auth form
  const [ownerPassword, setOwnerPassword] = useState('');
  
  // Tenant auth form
  const [tenantForm, setTenantForm] = useState({
    phone: '',
    password: '',
  });

  const fontClass = language === 'bn' ? "font-['Hind_Siliguri']" : '';

  const handleOwnerLogin = async () => {
    // Validate input
    const validation = ownerLoginSchema.safeParse({ password: ownerPassword });
    if (!validation.success) {
      toast({
        title: language === 'en' ? "Invalid input" : "অবৈধ ইনপুট",
        description: validation.error.errors[0]?.message || (language === 'en' ? "Please check your input." : "অনুগ্রহ করে আপনার ইনপুট পরীক্ষা করুন।"),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Authenticate via secure edge function
      const result = await loginAsOwner(ownerPassword);
      
      if (!result.success) {
        toast({
          title: language === 'en' ? "Login failed" : "লগইন ব্যর্থ",
          description: result.error || (language === 'en' ? "Invalid password." : "অবৈধ পাসওয়ার্ড।"),
          variant: "destructive",
        });
        return;
      }

      toast({
        title: language === 'en' ? "Welcome back!" : "স্বাগতম!",
        description: language === 'en' ? "You are now logged in as Owner." : "আপনি মালিক হিসেবে লগইন করেছেন।",
      });
      navigate('/dashboard');
    } catch {
      toast({
        title: language === 'en' ? "Error" : "ত্রুটি",
        description: language === 'en' ? "Something went wrong. Please try again." : "কিছু ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTenantLogin = async () => {
    // Validate input
    const validation = tenantLoginSchema.safeParse(tenantForm);
    if (!validation.success) {
      toast({
        title: language === 'en' ? "Invalid input" : "অবৈধ ইনপুট",
        description: validation.error.errors[0]?.message || (language === 'en' ? "Please check your input." : "অনুগ্রহ করে আপনার ইনপুট পরীক্ষা করুন।"),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Authenticate via secure backend
      const result = await loginAsTenant(tenantForm.phone, tenantForm.password);

      if (!result.success) {
        toast({
          title: language === 'en' ? "Login failed" : "লগইন ব্যর্থ",
          description: result.error || (language === 'en' ? "Invalid email or password." : "অবৈধ ইমেইল বা পাসওয়ার্ড।"),
          variant: "destructive",
        });
        return;
      }

      toast({
        title: language === 'en' ? "Welcome!" : "স্বাগতম!",
        description: language === 'en' ? `Welcome back, Demo Alex!` : `স্বাগতম, Demo Alex!`,
      });
      navigate('/tenant/dashboard');
    } catch {
      toast({
        title: language === 'en' ? "Error" : "ত্রুটি",
        description: language === 'en' ? "Something went wrong. Please try again." : "কিছু ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={cn("min-h-screen bg-background flex items-center justify-center p-4", fontClass)}
    >
      <div className="w-full max-w-md">
        <div className="absolute top-4 right-4">
          <LanguageSwitcher />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="text-center mb-8"
        >
          <div className="flex justify-center mb-4">
            <motion.div 
              initial={{ rotate: -10 }}
              animate={{ rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-lg"
            >
              <DoorOpen className="h-9 w-9 text-primary-foreground" />
            </motion.div>
          </div>
          <h1 className="text-3xl font-bold text-foreground">ডেমো ভবন</h1>
          <p className="text-lg font-medium text-primary mt-1">Rent Management</p>
          <p className="text-muted-foreground text-sm mt-1">
            {language === 'en' ? 'Your trusted rental management solution' : 'আপনার বিশ্বস্ত ভাড়া ব্যবস্থাপনা সিস্টেম'}
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
        {!loginType ? (
          <motion.div 
            key="selection"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Card 
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50"
                onClick={() => setLoginType('owner')}
              >
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {language === 'en' ? 'Property Owner' : 'সম্পত্তির মালিক'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {language === 'en' ? 'Manage rooms, tenants & payments' : 'কক্ষ, ভাড়াটে ও পেমেন্ট পরিচালনা করুন'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Card 
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50"
                onClick={() => setLoginType('tenant')}
              >
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary/50">
                    <User className="h-6 w-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {language === 'en' ? 'Tenant' : 'ভাড়াটে'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {language === 'en' ? 'View your payments & bills' : 'আপনার পেমেন্ট ও বিল দেখুন'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        ) : loginType === 'owner' ? (
          <motion.div
            key="owner"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>{language === 'en' ? 'Owner Login' : 'মালিক লগইন'}</CardTitle>
                <CardDescription>
                  {language === 'en' ? 'Enter your owner password to access the dashboard' : 'ড্যাশবোর্ড অ্যাক্সেস করতে আপনার ডেমো · demo-only'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="owner-password">
                    {language === 'en' ? 'Password' : 'পাসওয়ার্ড'}
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="owner-password"
                      type="password"
                      placeholder={language === 'en' ? 'Demo · demo-only' : 'ডেমো · demo-only'}
                      value={ownerPassword}
                      onChange={(e) => setOwnerPassword(e.target.value)}
                      className="pl-10 h-11"
                      onKeyDown={(e) => e.key === 'Enter' && handleOwnerLogin()}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                  <Button 
                    onClick={handleOwnerLogin} 
                    className="w-full" 
                    size="lg"
                    disabled={isLoading}
                  >
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {language === 'en' ? 'Login as Owner' : 'মালিক হিসেবে লগইন'}
                  </Button>
                </motion.div>
                <Button 
                  variant="ghost" 
                  className="w-full" 
                  onClick={() => { setLoginType(null); setOwnerPassword(''); }}
                  disabled={isLoading}
                >
                  {language === 'en' ? 'Back' : 'পিছনে'}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="tenant"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>{language === 'en' ? 'Tenant Login' : 'ভাড়াটে লগইন'}</CardTitle>
                <CardDescription>
                  {language === 'en' ? 'Login with your email' : 'আপনার ইমেইল দিয়ে লগইন করুন'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">
                    {language === 'en' ? 'Phone Number' : 'ফোন নম্বর'}
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder={language === 'en' ? 'Enter phone number' : 'ফোন নম্বর লিখুন'}
                      value={tenantForm.phone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '');
                        setTenantForm({ ...tenantForm, phone: value });
                      }}
                      className="pl-10 h-11"
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">
                    {language === 'en' ? 'Password' : 'পাসওয়ার্ড'}
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder={language === 'en' ? 'Enter password' : 'পাসওয়ার্ড লিখুন'}
                      value={tenantForm.password}
                      onChange={(e) => setTenantForm({ ...tenantForm, password: e.target.value })}
                      className="pl-10 h-11"
                      onKeyDown={(e) => e.key === 'Enter' && handleTenantLogin()}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                  <Button 
                    onClick={handleTenantLogin} 
                    className="w-full" 
                    size="lg"
                    disabled={isLoading}
                  >
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {language === 'en' ? 'Login' : 'লগইন'}
                  </Button>
                </motion.div>
                
                <Button 
                  variant="ghost" 
                  className="w-full" 
                  onClick={() => setLoginType(null)}
                  disabled={isLoading}
                >
                  {language === 'en' ? 'Back' : 'পিছনে'}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default Login;
