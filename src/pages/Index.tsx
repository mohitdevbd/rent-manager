import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';
import {
  DoorOpen,
  Users,
  CreditCard,
  Zap,
  Globe,
  UserCheck,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const FeatureCard = ({
  icon: Icon,
  title,
  description,
  delay,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  delay: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-50px' }}
    transition={{ duration: 0.5, delay }}
  >
    <Card className="h-full border-border/50 bg-card/80 backdrop-blur-sm hover:shadow-lg transition-shadow duration-300">
      <CardContent className="p-6 flex flex-col items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </CardContent>
    </Card>
  </motion.div>
);

const Index = () => {
  const navigate = useNavigate();
  const { userRole } = useApp();
  const { t, language } = useLanguage();
  const [showLanding, setShowLanding] = useState(false);

  useEffect(() => {
    if (userRole === 'owner') {
      navigate('/dashboard', { replace: true });
    } else if (userRole === 'tenant') {
      navigate('/tenant/dashboard', { replace: true });
    } else {
      setShowLanding(true);
    }
  }, [userRole, navigate]);

  if (!showLanding) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary animate-pulse">
          <DoorOpen className="h-8 w-8 text-primary-foreground" />
        </div>
      </div>
    );
  }

  const fontClass = language === 'bn' ? "font-['Hind_Siliguri']" : '';

  const features = [
    { icon: DoorOpen, titleKey: 'landingFeatureRooms', descKey: 'landingFeatureRoomsDesc' },
    { icon: Users, titleKey: 'landingFeatureTenants', descKey: 'landingFeatureTenantsDesc' },
    { icon: CreditCard, titleKey: 'landingFeaturePayments', descKey: 'landingFeaturePaymentsDesc' },
    { icon: Zap, titleKey: 'landingFeatureElectricity', descKey: 'landingFeatureElectricityDesc' },
    { icon: Globe, titleKey: 'landingFeatureBilingual', descKey: 'landingFeatureBilingualDesc' },
    { icon: UserCheck, titleKey: 'landingFeatureTenantPortal', descKey: 'landingFeatureTenantPortalDesc' },
  ];

  return (
    <div className={`min-h-screen bg-background ${fontClass}`}>
      {/* Navbar */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <DoorOpen className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-foreground">নমুনা ভবন</span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button size="sm" onClick={() => navigate('/login')}>
              {t('login')}
            </Button>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="relative flex min-h-[90vh] items-center justify-center px-4 pt-16">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary shadow-lg"
          >
            <DoorOpen className="h-10 w-10 text-primary-foreground" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground leading-tight"
          >
            {t('landingHeroTitle')}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mx-auto mt-5 max-w-xl text-base sm:text-lg text-muted-foreground"
          >
            {t('landingHeroSubtitle')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <Button size="lg" className="gap-2 w-full sm:w-auto" onClick={() => navigate('/login')}>
              {t('landingGetStarted')} <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="gap-2 w-full sm:w-auto"
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
            >
              {t('landingLearnMore')} <ChevronDown className="h-4 w-4" />
            </Button>
          </motion.div>

          {/* Role badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-10 flex items-center justify-center gap-4 flex-wrap"
          >
            <span className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground">
              🏠 {t('landingOwner')}
            </span>
            <span className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground">
              🧑‍💼 {t('landingTenant')}
            </span>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12 text-center"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
              {language === 'bn' ? 'আমাদের ফিচারসমূহ' : 'Our Features'}
            </h2>
            <p className="mt-3 text-muted-foreground">
              {language === 'bn'
                ? 'আপনার ভাড়া ব্যবস্থাপনাকে সহজ করার জন্য সবকিছু'
                : 'Everything you need to simplify your rental management'}
            </p>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <FeatureCard
                key={f.titleKey}
                icon={f.icon}
                title={t(f.titleKey)}
                description={t(f.descKey)}
                delay={i * 0.1}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-4 py-20 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-8 sm:p-12 text-center"
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
            {t('landingCtaTitle')}
          </h2>
          <p className="mt-3 text-muted-foreground">{t('landingCtaSubtitle')}</p>
          <Button size="lg" className="mt-8 gap-2" onClick={() => navigate('/login')}>
            {t('landingGetStarted')} <ArrowRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        {t('landingFooter')}
      </footer>
    </div>
  );
};

export default Index;
