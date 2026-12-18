import type { Language } from '@/contexts/LanguageContext';

const labels = {
  title: ['Puls grada', 'City pulse', 'Stadtpuls', 'Polso della città'],
  subtitle: ['Je li gužva? Odaberi dio grada i javi kako je tamo.', 'Busy out there? Choose an area and report what you see.', 'Viel los? Wähle eine Gegend und sag, wie es dort ist.', 'C’è folla? Scegli una zona e racconta come va.'],
  period: ['Dojave u zadnjih 60 min', 'Reports in the last 60 min', 'Meldungen der letzten 60 Min.', 'Segnalazioni degli ultimi 60 min'],
  latest: ['Zadnja', 'Latest', 'Zuletzt', 'Ultima'],
  pick: ['Odaberi dio grada', 'Select an area', 'Gegend wählen', 'Scegli una zona'],
  empty: ['Bez dojava', 'No reports', 'Keine Meldungen', 'Nessuna segnalazione'],
  first: ['Budi prvi glas iz ovog dijela grada.', 'Be the first to report from here.', 'Melde dich als Erstes von hier.', 'Lascia la prima segnalazione per questa zona.'],
  agree: ['Dojave se slažu', 'Reports agree', 'Übereinstimmende Meldungen', 'Segnalazioni concordi'],
  single: ['Jedna dojava', 'One report', 'Eine Meldung', 'Una segnalazione'],
  mixed: ['Različite dojave', 'Mixed reports', 'Verschiedene Meldungen', 'Segnalazioni diverse'],
  vote: ['Ako si tu, kako je sada?', 'Here now? What do you see?', 'Vor Ort? Wie ist es jetzt?', 'Sei qui? Com’è ora?'],
  status: ['Učitavam dojave…', 'Loading reports…', 'Meldungen laden…', 'Caricamento…'],
  pending: ['Šaljem…', 'Sending…', 'Wird gesendet…', 'Invio…'],
  cooldown: ['Ponovno možeš javiti za', 'Report again in', 'Neue Meldung in', 'Puoi segnalare di nuovo tra'],
  info: ['Kako funkcionira?', 'How does it work?', 'Wie funktioniert es?', 'Come funziona?'],
  method: ['Svaka dojava vrijedi sat vremena. Opis prikazujemo kad se najmanje dvije dojave slažu i nema suprotnih. Brojimo dojave, a ista osoba može ponovno javiti nakon 30 minuta.', 'Each report counts for an hour. A label requires at least two reports in agreement and no conflicting reports. We count reports. One person can report again after 30 minutes.', 'Jede Meldung zählt eine Stunde. Eine Bewertung braucht mindestens zwei übereinstimmende Meldungen ohne Widerspruch. Wir zählen Meldungen. Nach 30 Minuten kann dieselbe Person erneut melden.', 'Le segnalazioni valgono un’ora. Il riepilogo richiede almeno due segnalazioni concordi e nessuna contraria. Contiamo le segnalazioni. Dopo 30 minuti puoi segnalarlo di nuovo.'],
  privacy: ['Sam odabireš zonu. Puls ne traži GPS ni prijavu. Uz zonu i dojam šalje nasumičnu oznaku za svaku dojavu. Vrijeme zadnje dojave sprema se u preglednik.', 'Choose the area yourself. No GPS or sign-in required. Each report sends the area, response and a fresh random ID. The browser stores your last submission time.', 'Du wählst die Gegend. Kein GPS oder Login erforderlich. Gesendet werden Gegend, Eindruck und eine neue zufällige Kennung je Meldung. Die letzte Sendezeit bleibt im Browser.', 'Scegli tu la zona. Non servono GPS o accesso. Ogni invio include zona, risposta e un nuovo codice casuale. Il browser memorizza l’ora del tuo ultimo invio.'],
  ask: ['Pitaj ekipu', 'Ask friends', 'Freunde fragen', 'Chiedi agli amici'],
  message: ['Ako si u blizini, javi ima li gužve. Treba mi za dogovor s ekipom.', 'Nearby? Tell us if it’s busy so we can plan our outing.', 'Bist du in der Nähe? Sag uns, wie viel los ist, damit wir planen können.', 'Sei nei paraggi? Dicci se c’è folla per organizzare l’uscita.'],
  failed: ['Ne mogu učitati dojave.', 'Can’t load reports.', 'Meldungen nicht verfügbar.', 'Segnalazioni non disponibili.'],
  retry: ['Pokušaj ponovno', 'Try again', 'Erneut versuchen', 'Riprova'],
  limited: ['Prikazane su samo najnovije dojave. Nema dovoljno podataka za zajednički zaključak.', 'Only the latest reports are shown. No overall assessment is available.', 'Nur die neuesten Meldungen werden angezeigt. Keine Gesamtbewertung verfügbar.', 'Sono mostrate solo le segnalazioni più recenti. Nessun riepilogo disponibile.'],
  refresh: ['Osvježi', 'Refresh', 'Aktualisieren', 'Aggiorna'],
} as const;

export function pulseLabels(language: Language) {
  const index = { hr: 0, en: 1, de: 2, it: 3 }[language];
  return (key: keyof typeof labels) => labels[key][index];
}
