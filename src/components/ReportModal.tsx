import { Business } from '@/data/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertTriangle } from 'lucide-react';
import { TipForm } from './community/TipButton';

interface ReportModalProps {
  business: Business | null;
  open: boolean;
  onClose: () => void;
}

export function ReportModal({ business, open, onClose }: ReportModalProps) {
  const { t, language } = useLanguage();
  if (!business) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-status-warning" />
            {t('report.title')}
          </DialogTitle>
          <DialogDescription>{business.name} · {language==='hr'?'Dojavu provjerava uredništvo. Izostavi osobne podatke.':'Tips are reviewed before publication.'}</DialogDescription>
        </DialogHeader>
        <TipForm topic="mjesto" subject={business.name} context={business.address + ' · ' + business.id} />
      </DialogContent>
    </Dialog>
  );
}
