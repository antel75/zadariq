import { useState } from 'react';
import { Check, Copy, ExternalLink, Facebook, Mail, MessageCircle, Send, Share2, Smartphone } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { publicShareUrl } from '@/lib/share';
import './ShareAction.css';

type Props = { title: string; text: string; path: string; label?: string; compact?: boolean };

export function ShareOptions({ title, text, url }: Omit<Props, 'path'> & { url: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState(false);
  const message = [text, url].join('\n');
  const enc = encodeURIComponent;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch { setManual(true); }
  }
  async function share() {
    try { await navigator.share({ title, text, url }); }
    catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) setError(true); }
  }
  return <div className="zi-share-list">
    <p>{text}</p>
    <a target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text=' + enc(message)}>
      <MessageCircle /> WhatsApp <ExternalLink />
    </a>
    <a target="_blank" rel="noopener noreferrer" href={'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)}>
      <Facebook /> Facebook <ExternalLink />
    </a>
    <a target="_blank" rel="noopener noreferrer" href={'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(text)}>
      <Send /> Telegram <ExternalLink />
    </a>
    <a href={'mailto:?subject=' + enc(title) + '&body=' + enc(message)}><Mail /> E-pošta <ExternalLink /></a>
    {typeof navigator.share === 'function' &&
      <button onClick={share}><Smartphone /> Ostale aplikacije <Share2 /></button>}
    <button onClick={copy} aria-live="polite">
      {copied ? <Check /> : <Copy />}{copied ? 'Poveznica je kopirana' : 'Kopiraj poveznicu'}
    </button>
    {manual && <input className="iq-input" aria-label="Poveznica za kopiranje" readOnly value={url}
      onFocus={e => e.currentTarget.select()} />}
    {error && <p role="alert">Dijeljenje nije uspjelo. Kopiraj poveznicu.</p>}
  </div>;
}

export function ShareAction({ title, text, path, label = 'Podijeli', compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const url = publicShareUrl(path);
  return <>
    <button type="button" className={'zi-share' + (compact ? ' zi-share-icon' : '')}
      onClick={() => setOpen(true)} aria-label={label + ' · ' + title} title={label}>
      <Share2 size={17} aria-hidden />{!compact && label}
    </button>
    {open && <Dialog open onOpenChange={setOpen}>
      <DialogContent className="iq-panel zi-share-panel">
        <DialogTitle className="iq-panel-title">Pošalji ekipi</DialogTitle>
        <DialogDescription>{title}</DialogDescription>
        {!['www.zadariq.city','zadariq.city'].includes(location.hostname) &&
          <p className="iq-fine">Dijeli se javna adresa ZadarIQ-a. Nova stranica bit će dostupna nakon objave.</p>}
        <ShareOptions title={title} text={text} url={url} />
      </DialogContent>
    </Dialog>}
  </>;
}
