import { Download, Monitor, Smartphone } from 'lucide-react';
import type { StudioData } from '@/lib/photos/client';

type Photo=StudioData['photos'][number];
const count=new Intl.NumberFormat('hr-HR');

function counted(photo: Photo) {
  return photo.status!=='pending' && photo.publishedAt && Date.parse(photo.publishedAt)<=Date.now() && photo.downloads;
}

export function DownloadStats({photos}: Pick<StudioData,'photos'>) {
  const works=photos.filter(counted);
  if (!works.length) return null;
  const totals=works.reduce((sum,work)=>({
    mobile:sum.mobile+work.downloads.mobile,
    desktop:sum.desktop+work.downloads.desktop,
  }),{mobile:0,desktop:0});
  return <section className="au-stats" aria-label="Moja preuzimanja">
    <dl>
      <div><dt><Download size={17}/> Preuzimanja</dt><dd>{count.format(totals.mobile+totals.desktop)}</dd></div>
      <div><dt><Smartphone size={17}/> Mobitel</dt><dd>{count.format(totals.mobile)}</dd></div>
      <div><dt><Monitor size={17}/> Računalo</dt><dd>{count.format(totals.desktop)}</dd></div>
    </dl>
    <p>Brojke nisu javne. Brojimo predaje datoteka pregledniku, uključujući ponovljena preuzimanja. Pregledi fotografija se ne broje.</p>
  </section>;
}

export function WorkStats({item}: {item:Photo}) {
  if(!counted(item)) return null;
  return <p className="au-work-stats">Preuzimanja · Mobitel {count.format(item.downloads.mobile)} · Računalo {count.format(item.downloads.desktop)}</p>;
}
