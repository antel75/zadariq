import { zagrebDate } from '@/lib/radar/calendar';

export const DAYS = [
  { key: 'mon', label: 'Ponedjeljak' },
  { key: 'tue', label: 'Utorak' },
  { key: 'wed', label: 'Srijeda' },
  { key: 'thu', label: 'Četvrtak' },
  { key: 'fri', label: 'Petak' },
  { key: 'sat', label: 'Subota' },
  { key: 'sun', label: 'Nedjelja' },
] as const;

export const emptyHours = {mon:'',tue:'',wed:'',thu:'',fri:'',sat:'',sun:''};
export type Details = {
  name:string; address:string; phone:string; website:string; description:string; forte:string;
  hours:Record<string,string>;
};

export function decodeNotes(value?:string | null) {
  const result = {description:'',forte:'',hours:{...emptyHours}};
  if (!value) return result;
  try {
    const notes = JSON.parse(value);
    if (typeof notes?.description === 'string') result.description = notes.description;
    if (typeof notes?.forte === 'string') result.forte = notes.forte;
    for (const {key,label} of DAYS) {
      const hour = notes?.hours?.[key] ?? notes?.hours?.[label];
      if (typeof hour === 'string') result.hours[key] = hour;
    }
  } catch {
    // Older unstructured notes can contain internal moderation text.
  }
  return result;
}

export function contactError(form: Pick<Details,'name'|'address'|'phone'|'website'>) {
  if (!form.name.trim() || !form.address.trim()) return 'Upišite naziv i adresu objekta.';
  if (/[<>]/.test(form.name + form.address)) return 'Naziv i adresa ne smiju sadržavati oznake HTML-a.';
  if (form.phone.trim() && (!/^\+?[\d\s()/-]+$/.test(form.phone.trim()) || !/^\d{5,15}$/.test(form.phone.replace(/\D/g,'')))) {
    return 'Provjerite telefonski broj.';
  }
  if (form.website.trim()) {
    try {
      const url = new URL(form.website.trim());
      if (!['https:','http:'].includes(url.protocol) || url.username || url.password) throw Error();
    } catch { return 'Upišite punu poveznicu, primjerice https://primjer.hr.'; }
  }
  return '';
}

export function categoryId(category:string, sub:string) {
  if (sub === 'Ljekarna') return 'pharmacy';
  if (['Bar','Kafić'].includes(sub)) return 'cafes';
  if (['Stomatolog','Ortodoncija','Oralna kirurgija'].includes(sub)) return 'dentist';
  if (category === 'ugostiteljstvo') return 'restaurants';
  if (category === 'trgovina') return 'shops';
  if (category === 'zdravlje' && sub !== 'Veterinar') return 'medicine';
  return category;
}

export function offerDates(from:string,to:string,at = new Date()) {
  const valid = (s:string) => {
    const date = new Date(s + 'T12:00Z');
    return /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10) === s;
  };
  return valid(from) && valid(to) && to >= from && to >= zagrebDate(at);
}

export function afterLogin(id:string | null) {
  return id && /^[a-zA-Z0-9_-]{1,90}$/.test(id) ? '/owner/claim?id=' + id : '/owner/dashboard';
}
