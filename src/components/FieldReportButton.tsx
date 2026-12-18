import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { MapPin, Check, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { businesses } from '@/data/mockData';

const copy = {
  hr: ['Probni prikaz', 'Isprobaj potvrdu radnog vremena na primjerima iz imenika. Tvoj odabir ostaje u ovom prozoru i ne šalje se.'],
  en: ['Preview', 'Try confirming opening hours using directory examples. Your choice stays in this window and is never sent.'],
  de: ['Vorschau', 'Teste die Bestätigung der Öffnungszeiten mit Beispielen aus dem Verzeichnis. Deine Auswahl bleibt in diesem Fenster und wird nicht gesendet.'],
  it: ['Anteprima', 'Prova a confermare gli orari con alcuni esempi. La tua scelta rimane in questa finestra e non viene inviata.'],
};

export function FieldReportButton() {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  return (
    <>
      <button onClick={() => setOpen(true)}>
        <MapPin size={17} />
        {t('field.iAmHere')}
        <small>{copy[language][0]}</small>
      </button>
      <Dialog open={open} onOpenChange={value => { setOpen(value); setAnswers({}); }}>
        <DialogContent className="sm:max-w-md rounded-2xl max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-accent" />
              {t('field.title')}
            </DialogTitle>
            <DialogDescription>{copy[language][1]}</DialogDescription>
          </DialogHeader>
          <div className="divide-y divide-border">
            {businesses.slice(0, 5).map(b => (
              <div key={b.id} className="flex items-center justify-between gap-2 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold">{b.name}</p>
                  <p className="text-xs text-muted-foreground">{b.address}</p>
                </div>
                {(['open', 'closed'] as const).map(status => {
                  const Icon = status === 'open' ? Check : X;
                  return (
                    <button
                      key={status}
                      onClick={() => setAnswers(prev => ({ ...prev, [b.id]: status }))}
                      aria-label={b.name + ' · ' + t('status.' + status)}
                      aria-pressed={answers[b.id] === status}
                      className="p-2.5 rounded-full border border-border hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                    >
                      <Icon size={18} />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
