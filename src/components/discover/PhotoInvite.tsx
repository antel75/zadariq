import { ArrowRight, ArrowUpRight, Gift, Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ShareAction } from '@/components/ShareAction';
import { DownloadButton } from '@/components/photos/Wallpapers';
import { authorLink, previewSrc } from '@/lib/photos/weekly';
import { photoPath } from '@/lib/photos/collection';
import type { GalleryEntry } from '@/lib/photos/client';
import './PhotoInvite.css';

type Props = {
  shot: GalleryEntry;
  archive: boolean;
  onFailure: (src: string) => void;
};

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
        {external ? (
          <a className="iq-gift-credit" href={external.url} target="_blank" rel="noopener noreferrer">
            <strong>{credit}</strong>
            <span>{external.label}</span>
            <ArrowUpRight size={15} aria-hidden />
          </a>
        ) : <span className="iq-gift-credit">{credit}</span>}
        <p>Preuzmi besplatnu pozadinu</p>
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
