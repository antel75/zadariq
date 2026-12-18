import type { Language } from '@/contexts/LanguageContext';

const labels = {
  today: ['Danas', 'Today', 'Heute', 'Oggi'],
  tomorrow: ['Sutra', 'Tomorrow', 'Morgen', 'Domani'],
  now: ['Sada', 'Now', 'Jetzt', 'Ora'],
  local: ['Zadarsko vrijeme', 'Zadar time', 'Ortszeit Zadar', 'Ora locale di Zara'],
  share: ['Podijeli', 'Share', 'Teilen', 'Condividi'],
  parking: ['Parking u Zadru', 'Parking in Zadar', 'Parken in Zadar', 'Parcheggio a Zara'],
  zones: ['Zone 1–4', 'Zones 1–4', 'Zonen 1–4', 'Zone 1–4'],
  limit: ['Najviše 3 sata', 'Up to 3 hours', 'Maximal 3 Stunden', 'Massimo 3 ore'],
  resident: ['Za stanare Poluotoka. Ostali do 1 sat.', 'For peninsula residents. Others up to 1 h.', 'Für Anwohner der Halbinsel. Sonst max. 1 Std.', 'Per i residenti della penisola. Altri max 1 ora.'],
  firstFree: ['Prvi sat besplatan', 'First hour free', 'Erste Stunde gratis', 'Prima ora gratuita'],
  station: ['Autobusni i željeznički kolodvor', 'Bus and train station', 'Bus- und Bahnhof', 'Stazione autobus e treni'],
  hour: ['sat', 'hour', 'Std.', 'ora'],
  day: ['dan', 'day', 'Tag', 'giorno'],
  allDay: ['Cijeli dan besplatno', 'Free all day', 'Ganztags kostenlos', 'Gratis tutto il giorno'],
  map: ['Karta zona', 'Zone map', 'Zonenkarte', 'Mappa delle zone'],
  before: ['Naplata od', 'Charged from', 'Gebühren ab', 'A pagamento dalle'],
  after: ['Naplata do', 'Charged until', 'Gebühren bis', 'A pagamento fino alle'],
  ended: ['Naplata je završila za taj dan.', 'Charging has ended for the day.', 'Gebührenzeit für diesen Tag beendet.', 'Tariffa terminata per il giorno selezionato.'],
  hours: ['Naplata', 'Paid hours', 'Gebührenzeiten', 'Orario a pagamento'],
  sms: ['Prije plaćanja provjeri oznaku zone. U SMS upiši registraciju vozila. Naknada operateru iznosi 0,13 €.', 'Check the zone sign. Text the vehicle registration number. Mobile operator fee €0.13.', 'Zonenschild prüfen. Kennzeichen per SMS senden. Betreibergebühr 0,13 €.', 'Verifica la zona. Invia la targa via SMS. Tariffa operatore 0,13 €.'],
  tariff: ['Cjenik', 'Rates', 'Preise', 'Tariffe'],
  bus: ['Gradski', 'City bus', 'Stadtbus', 'Urbano'],
  outer: ['Okolica', 'Regional', 'Regional', 'Regionali'],
  sea: ['Otoci', 'Islands', 'Inseln', 'Isole'],
  more: ['Ostale brodske linije', 'Other boats and ferries', 'Weitere Schiffe und Fähren', 'Altri traghetti e navi'],
  departures: ['Polasci iz Zadra', 'Departures from Zadar', 'Abfahrten ab Zadar', 'Partenze da Zara'],
  warning: ['Vremena su iz redovnog rasporeda. Prije puta provjeri izmjene.', 'Scheduled times only. Check for changes before travelling.', 'Laut Fahrplan. Änderungen vor der Fahrt prüfen.', 'Orari programmati. Verifica le modifiche prima di partire.'],
  upcoming: ['Preostali polasci', 'Upcoming departures', 'Weitere Abfahrten', 'Prossime partenze'],
  full: ['Oba smjera', 'Both directions', 'Beide Richtungen', 'Entrambe le direzioni'],
  changes: ['Izmjene', 'Changes', 'Änderungen', 'Modifiche'],
  stops: ['Privremene trase', 'Temporary routes', 'Umleitungen', 'Deviazioni'],
  via: ['Preko Ošljaka', 'Via Ošljak', 'Über Ošljak', 'Via Ošljak'],
  advent: ['U 00:30 iz Gaženice 19. i 20. prosinca. Kartu kupi unaprijed.', '00:30 from Gaženica on 19 and 20 December. Buy tickets in advance.', '00:30 ab Gaženica am 19. und 20. Dezember. Tickets im Voraus kaufen.', '00:30 da Gaženica il 19 e 20 dicembre. Acquista il biglietto in anticipo.'],
  night: ['Besplatno s Adventa', 'Free Advent bus', 'Kostenloser Adventsbus', 'Bus gratuito dell’Avvento'],
  disruption: ['Izmjena za Mali Lošinj', 'Mali Lošinj change', 'Änderung Mali Lošinj', 'Modifica per Lussinpiccolo'],
  school: ['Dodatni polazak u 13:15 samo za nastavnih dana.', 'Extra 13:15 departure on school days only.', 'Zusätzliche Fahrt um 13:15 nur an Schultagen.', 'Partenza extra alle 13:15 solo nei giorni di scuola.'],
  stationCity: ['Autobusni kolodvor Zadar', 'Zadar bus station', 'Busbahnhof Zadar', 'Autostazione di Zara'],
  empty: ['Za ovaj odabir nema prikazanih polazaka.', 'No departures listed for this selection.', 'Für diese Auswahl sind keine Abfahrten gelistet.', 'Nessuna partenza in elenco per questa scelta.'],
  expired: ['Datum iz poveznice je prošao. Prikazan je današnji dan.', 'This date has passed. Showing today.', 'Das Datum ist vorbei. Heute wird angezeigt.', 'La data è passata. È visualizzato oggi.'],
};

export function cityLabels(language: Language) {
  const index = { hr: 0, en: 1, de: 2, it: 3 }[language];
  return (key: keyof typeof labels) => labels[key][index];
}
