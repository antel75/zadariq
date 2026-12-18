import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useLocation } from 'react-router-dom';

const STORAGE_KEY = 'zadariq-legal-dismissed';

const texts = {
  hr: 'ZadarIQ je informativni gradski agregator. Podaci dolaze iz javnih izvora i zajednice te mogu kasniti ili odstupati. Za službene i pravno važeće informacije provjerite izvorni servis.',
  en: 'ZadarIQ is an informational city aggregator. Data comes from public sources and the community and may be delayed or inaccurate. For official and legally binding information, please check the original service.',
  de: 'ZadarIQ ist ein informativer Stadtaggregator. Daten stammen aus öffentlichen Quellen und der Community und können verzögert oder ungenau sein. Für offizielle und rechtlich verbindliche Informationen prüfen Sie bitte den Originaldienst.',
  it: 'ZadarIQ è un aggregatore informativo cittadino. I dati provengono da fonti pubbliche e dalla comunità e potrebbero essere in ritardo o imprecisi. Per informazioni ufficiali e legalmente vincolanti, consultare il servizio originale.',
};

export function LegalNoticeBar() {
  const { pathname } = useLocation();
  const { language } = useLanguage();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(localStorage.getItem(STORAGE_KEY) === '1');
  }, []);

  // The discovery pages have inline source notices and a permanent notice in the footer.
  if (dismissed || ['/', '/spremljeno', '/cijene'].includes(pathname) || pathname.startsWith('/otkrice/')) return null;

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setDismissed(true);
  };

  return (
    <div className="bg-muted text-foreground py-4">
      <div className="iq-wrap flex items-center gap-4">
        <p className="text-xs text-muted-foreground leading-relaxed flex-1">
          {texts[language]}
        </p>
        <button
          onClick={handleDismiss}
          className="p-2 rounded-full hover:bg-muted transition-colors flex-shrink-0 mt-0.5"
          aria-label="Close"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
}
