import { CityHeading } from '@/components/CityShell';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { ArrowUpRight, Landmark, Building2, Wrench } from 'lucide-react';
import { motion } from 'framer-motion';
import { Footer } from '@/components/Footer';

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.05, duration: 0.35 },
  }),
};

const menuItems = [
  { id: 'grad-zadar', labelKey: 'publicServices.gradZadar', route: '/public-services/grad-zadar', icon: Landmark, desc: 'Narodni trg 1, Zadar' },
  { id: 'zadarska-zupanija', labelKey: 'publicServices.zadarskaZupanija', route: '/public-services/zadarska-zupanija', icon: Building2, desc: 'Božidara Petranovića 8, Zadar' },
  { id: 'komunalne-tvrtke', labelKey: 'utilities.menuLabel', route: '/utility-companies', icon: Wrench, desc: 'Čistoća, Vodovod, HEP...' },
];

export default function PublicServicesMenu() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="city-page">
      <CityHeading title={t('publicServices.title')} />

      <main className="city-content">
        <div className="city-grid">
          {menuItems.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.id}
                onClick={() => navigate(item.route)}
                className="city-directory-item bg-card border border-border text-left"
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                custom={i}
              >
                <div className="city-icon">
                  <Icon size={23} />
                </div>
                <ArrowUpRight size={20} />
                <div className="min-w-0">
                  <h2>{t(item.labelKey)}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
