import { ArrowRight, ArrowUpRight, Gift, Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ShareAction } from '@/components/ShareAction';
import { DownloadButton } from '@/components/photos/Wallpapers';
import { authorLink, previewSrc } from '@/lib/photos/weekly';
import { photoPath } from '@/lib/photos/collection';
import { authorPath } from '@/lib/photos/exhibitions';
import type { GalleryEntry } from '@/lib/photos/client';
import type { Spotlight } from '@/lib/photos/spotlight';
import './PhotoInvite.css';

type Props = {
  shot: GalleryEntry;
  archive: boolean;
  onFailure: (src: string) => void;
};

export function PhotographerInvite({ feature: { shot, month } }: { feature: Spotlight }) {
  const src = previewSrc(shot, 'desktop');
  return <Link className="iq-month" to={authorPath(shot.author)}>
    <img key={src} src={src} loading="lazy" alt="" referrerPolicy="no-referrer"
      onError={event => { event.currentTarget.hidden = true; }} />
    <span className="iq-month-caption">
      <span className="iq-month-label">Fotograf mjeseca</span>
      <span className="iq-month-date">{month}</span>
      <span className="iq-month-signature"><strong>© {shot.author}</strong> <em>{shot.title}</em></span>
    </span>
    <span className="iq-month-action">Pogledaj izložbu <ArrowRight size={17} aria-hidden /></span>
  </Link>;
}

export function PhotoInvite({ shot, archive, onFailure }: Props) {
  const page = photoPath(shot.id);
  const external = authorLink(shot);
  const landscape = previewSrc(shot, 'desktop');
  const portrait = previewSrc(shot, 'mobile');
  const credit = shot.illustration ? 'ZadarIQ · ilustracija' : '© ' + shot.author;

  return (
    <>
      <picture key={landscape + portrait} className="iq-gift-cover">
        {/* The short mobile banner has a landscape frame too. Show the real phone crop in the gallery. */}
        <img
          src={landscape}
          alt=""
          referrerPolicy="no-referrer"
          onError={({ currentTarget }) => {
            const url = currentTarget.currentSrc;
            onFailure(url && url === new URL(portrait, document.baseURI).href ? portrait : landscape);
          }}
        />
      </picture>
      <div className="iq-gift-top">
        <span className="iq-gift-badge">
          {archive ? <Images size={17} aria-hidden /> : <Gift size={17} aria-hidden />}
          {archive ? 'Iz zbirke' : 'Poklon tjedna'}
        </span>
        <ShareAction compact path={page} title={shot.title}
          text={'Besplatna pozadina sa ZadarIQ-a · ' + shot.title + ' · ' + credit} />
      </div>
      <div className="iq-gift-copy" aria-live="polite">
        <h1><Link to={page} title={shot.title}>{shot.title}</Link></h1>
        <div className="iq-gift-credit">
          {shot.illustration ? credit : <Link to={authorPath(shot.author)} title="Pogledaj izložbu autora"><strong>{credit}</strong></Link>}
          {external && <a href={external.url} target="_blank" rel="noopener noreferrer" aria-label={shot.author+' · '+external.label}>
            <span>{external.label}</span><ArrowUpRight size={15} aria-hidden />
          </a>}
        </div>
        <p>Besplatna pozadina za osobnu upotrebu</p>
        <div className="iq-gift-downloads" key={shot.id}>
          <DownloadButton shot={shot} format="mobile" className="iq-btn iq-gift-mobile" />
          <DownloadButton shot={shot} format="desktop" className="iq-btn iq-gift-desktop" />
        </div>
      </div>
      <Link to="/pozadine" className="iq-gift-more">
        Galerija <ArrowRight size={15} aria-hidden />
      </Link>
    </>
  );
}
