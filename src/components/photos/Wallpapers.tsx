import { useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import type { GalleryEntry } from '@/lib/photos/client';
import { sizes, type Format } from '@/lib/photos/weekly';

type Props={shot:GalleryEntry;format:Format;className?:string;long?:boolean};
export function DownloadButton({shot,format,className,long}:Props) {
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState('');
  const src=shot[format];
  if (!src) return null;
  const {name,label,width,height}=sizes[format];
  const caption='Preuzmi za '+name.toLocaleLowerCase('hr')+' · '+label;
  async function save(){
    if (busy) return;
    setBusy(true);setFailed('');
    let url='';
    try {
      const result=await fetch(src,{credentials:'omit',referrerPolicy:'no-referrer'});
      if (!result.ok) throw Error();
      const blob=await result.blob();
      if (!blob.size || blob.type!=='image/jpeg') throw Error();
      url=URL.createObjectURL(blob);
      const img=new Image();
      img.src=url;
      await img.decode();
      if (img.naturalWidth!==width || img.naturalHeight!==height) throw Error();
      const link=document.createElement('a');
      link.href=url;
      const title=[shot.author,shot.title].join('-').replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,100);
      link.download=title+'-'+width+'x'+height+'.jpg';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch { setFailed(src); }
    finally {
      if(url) window.setTimeout(()=>URL.revokeObjectURL(url),60000);
      setBusy(false);
    }
  }
  return <>
    <button type="button" className={className} aria-label={caption} aria-busy={busy}
      disabled={busy} onClick={save} title={width+' × '+height+' px · JPG'}>
      {busy ? <LoaderCircle aria-hidden size={17} className="animate-spin" /> : <Download aria-hidden size={17}/>}
      {busy ? 'Preuzimam…' : long ? caption : name+' · '+label}
    </button>
    {failed===src && <span role="alert">Preuzimanje nije uspjelo. Osvježi stranicu i pokušaj ponovno.</span>}
  </>;
}
