import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { GalleryEntry } from '@/lib/photos/client';
import './PhotoInvite.css';

const example = '/otkrica/zadar.jpg';

export function PhotoInvite() {
  const [photo, setPhoto] = useState<GalleryEntry>();
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    let active = true;
    // Keep the gallery client off the initial load and out of unrelated routes.
    import('@/lib/photos/client')
      .then(({ getGallery }) => getGallery())
      .then((entries) => {
        if (!active) return;
        setPhoto(entries.find((entry) => entry.desktop || entry.mobile));
        setEmpty(entries.length === 0);
      })
      .catch(() => { /* Keep the local example available when the gallery is offline. */ });
    return () => { active = false; };
  }, []);

  return (
    <Link className="iq-photo-invite" to={photo ? '/pozadine?id=' + encodeURIComponent(photo.id) : '/pozadine'}>
      <picture key={photo?.id || 'demo'}>
        {photo?.mobile && <source media="(max-width: 640px)" srcSet={photo.mobile} />}
        <img
          src={photo?.desktop || photo?.mobile || example}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          loading="lazy"
          className={photo ? undefined : 'iq-photo-example'}
          onError={() => setPhoto(undefined)}
        />
      </picture>
      <span className="iq-photo-copy">
        <strong>Zadar <em>na ekranu</em><span>.</span></strong>
        <span>{photo
          ? 'Besplatne pozadine za mobitel i računalo.'
          : empty ? 'Prva kolekcija fotografija je u pripremi.' : 'Pozadine i čuvar zaslona za tvoj uređaj.'}</span>
        <small>{photo ? `© ${photo.author} · ${photo.title}` : 'Ogledni prikaz · AI ilustracija'}</small>
      </span>
      <span className="iq-photo-action">
        {photo ? 'Odaberi pozadinu' : 'Isprobaj čuvar zaslona'} <ArrowRight size={17} aria-hidden />
      </span>
    </Link>
  );
}
