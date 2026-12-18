import { Business } from '@/data/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertTriangle, Mail } from 'lucide-react';

interface ReportModalProps {
  business: Business | null;
  open: boolean;
  onClose: () => void;
}

export function ReportModal({ business, open, onClose }: ReportModalProps) {
  const { t, language } = useLanguage();
  const description = {
    hr: 'Odaberite razlog i pošaljite prijavu iz svoje aplikacije za e-poštu.',
    en: 'Choose a reason and send the report from your email app.',
    de: 'Wählen Sie einen Grund und senden Sie die Meldung in Ihrer E-Mail-App.',
    it: 'Scegli un motivo e invia la segnalazione dalla tua app di posta.',
  };
  if (!business) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-status-warning" />
            {t('report.title')}
          </DialogTitle>
          <DialogDescription>{business.name} · {description[language]}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {['closed', 'moved', 'wrongHours', 'phoneIncorrect'].map((type) => {
            const reason = t(`report.${type}`);
            const subject = encodeURIComponent(reason + ' · ' + business.name);
            const body = encodeURIComponent([business.name, business.address, business.id, reason].join('\n'));
            return (
              <a key={type} onClick={onClose} href={`mailto:kontakt@zadariq.city?subject=${subject}&body=${body}`}
                className="flex items-center gap-3 p-3 border rounded-2xl font-semibold text-sm hover:bg-muted">
                <Mail size={17} />{reason}
              </a>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
