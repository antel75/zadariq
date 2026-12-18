import { ArrowLeft, ArrowRight, ArrowUpRight, Camera, Gift, Images, Monitor, Smartphone } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import type { GalleryEntry } from '@/lib/photos/client';
import { photoPath } from '@/lib/photos/collection';
import { authorPath, exhibitions, preparedProfile, type Exhibition } from '@/lib/photos/exhibitions';
import { exhibitionCalendar, isGuest, publicationMonth, yearPath, type Spotlight } from '@/lib/photos/spotlight';
import { useWallpapers } from '@/lib/photos/useWallpapers';
import { previewSrc } from '@/lib/photos/weekly';
import './Izlozbe.css';

function photoCount(n: number) {
  const few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
  return n + (few ? ' fotografije' : ' fotografija');
}

function Print({ shot, lazy = false }: { shot: GalleryEntry; lazy?: boolean }) {
  return <span className={'ex-print' + (shot.desktop ? '' : ' ex-portrait')}>
    <img alt={shot.title} src={previewSrc(shot, 'desktop')} loading={lazy ? 'lazy' : 'eager'} referrerPolicy="no-referrer" />
  </span>;
}

function ExhibitionCard({ show, lazy }: { show: Exhibition; lazy: boolean }) {
  return <Link className="ex-invite" to={show.path} aria-label={'Otvori izložbu · ' + show.author}>
    <Print shot={show.shots[0]} lazy={lazy} />
    <div className="ex-invite-caption">
      <div>
        <h2>{show.author}</h2>
        <span>{photoCount(show.shots.length)}</span>
      </div>
      <span className="ex-go">Otvori izložbu <ArrowRight size={18} /></span>
    </div>
  </Link>;
}

function FeaturedAuthor({ feature, count }: { feature: Spotlight; count: number }) {
  const { shot, mode, month } = feature;
  return <section className="ex-feature" aria-labelledby="ex-featured-author">
    <Link to={photoPath(shot.id)} aria-label={'Pogledaj pozadinu · ' + shot.title}>
      <Print shot={shot} />
    </Link>
    <div className="ex-feature-text">
      <div className="ex-label">{mode === 'editorial' ? 'Fotograf mjeseca' : 'Izdvojeni gost'}</div>
      <p className="ex-month">{month}</p>
      <h2 id="ex-featured-author">{shot.author}</h2>
      <p>{photoCount(count)}</p>
      {shot.story && <p className="ex-blurb">{shot.story}</p>}
      <Link to={photoPath(shot.id)} className="ex-feature-title">{shot.title} <ArrowUpRight size={17} /></Link>
      <Link to={authorPath(shot.author)} className="iq-btn iq-yellow" aria-label={'Otvori izložbu · ' + shot.author}>
        Otvori izložbu <ArrowRight size={18} />
      </Link>
    </div>
  </section>;
}

function Index({ shows, latestYear, feature }: { shows: Exhibition[]; latestYear?: string; feature?: Spotlight }) {
  const featured = feature && shows.find(show => show.path === authorPath(feature.shot.author));
  const remaining = shows.filter(show => show !== featured);
  return <>
    <header className="ex-intro">
      <h1>Autorski <em>kutak</em><span>.</span></h1>
      <p>Odaberi autora, razgledaj izložbu i besplatno preuzmi omiljeni kadar za svoj ekran.</p>
    </header>
    {latestYear && <Link className="ex-year-invite" to={yearPath(latestYear)}>
      <Images size={18} />Godišnja izložba <span>{latestYear}.</span> <ArrowRight size={17} />
    </Link>}
    {featured && <FeaturedAuthor feature={feature} count={featured.shots.length} />}
    {remaining.length > 0 && <section aria-label="Izložbe po autorima" className="ex-authors">
      {remaining.map((show, i) => <ExhibitionCard key={show.path} show={show} lazy={!!featured || i > 1} />)}
    </section>}
  </>;
}

function Artist({ show, feature }: { show: Exhibition; feature?: Spotlight }) {
  const { author, path, shots, link } = show;
  const words = author.trim().split(/\s+/);
  const initials = words.slice(0, 2).map(w => [...w][0]).join('').toLocaleUpperCase('hr');
  const last = words.length > 1 && words.pop();
  return <header className={'ex-artist' + (shots.length ? '' : ' ex-artist-empty')}>
    <div className="ex-monogram" aria-hidden="true">
      <svg viewBox="0 0 480 380" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
        {Array.from({ length: 17 }, (_, i) =>
          <path key={i} d={`M-30 ${135 + i * 18} C155 ${50 + i * 10} 245 ${490 - i * 6} 520 ${-40 + i * 23}`} />)}
      </svg>
      <span>{initials}</span>
    </div>
    <div className="ex-identity">
      <div className="ex-label">{feature?.mode === 'editorial' && authorPath(feature.shot.author) === path
        ? 'Fotograf mjeseca · ' + feature.month : 'Autorski kutak'}</div>
      <h1>{words.join(' ')}{last && <> <em>{last}</em></>}<span>.</span></h1>
      {shots.length ? <p>{photoCount(shots.length)} za osobnu upotrebu</p> :
        <p>Ovdje još nema objavljenih pozadina. Više fotografija potraži na autorovoj stranici.</p>}
      <div className="ex-actions">
        {link && <a className="iq-btn iq-yellow" href={link.url} target="_blank" rel="noopener noreferrer">
          {link.label} <ArrowUpRight size={18} />
        </a>}
        {shots.length > 0 && <ShareAction path={path} label="Podijeli izložbu" title={author}
          text={author + ' · Pogledaj izložbu i izaberi besplatnu pozadinu na ZadarIQ-u.'} />}
      </div>
    </div>
  </header>;
}

function Works({ shots, gift, annual = false }: { shots: GalleryEntry[]; gift?: string; annual?: boolean }) {
  return <section className="ex-works" aria-label="Izložene fotografije">
    {shots.map((shot, i) =>
      <article key={shot.id} className="ex-work">
        <Link to={photoPath(shot.id)} aria-label={'Pogledaj pozadinu · ' + shot.title}>
          <Print shot={shot} lazy={i > 1} />
          <div className="ex-caption">
            <h2>{shot.title}</h2>
            <ArrowUpRight size={23} />
          </div>
        </Link>
        {annual && <div className="ex-byline">
          <Link to={authorPath(shot.author)}>© {shot.author} <ArrowRight size={15} /></Link>
          <time dateTime={shot.publishedAt}>{publicationMonth(shot)}</time>
        </div>}
        {shot.story?.trim() && (isGuest(shot)
          ? <figure className="ex-story">
              <blockquote>{shot.story}</blockquote>
              {!annual && <figcaption>{shot.author}</figcaption>}
            </figure>
          : <p className="ex-summary">{shot.story}</p>)}
        <div className="ex-formats">
          {shot.id === gift && <strong><Gift size={15} />Poklon tjedna</strong>}
          {shot.mobile && <span><Smartphone size={15} />Mobitel · 2K</span>}
          {shot.desktop && <span><Monitor size={15} />Računalo · 4K</span>}
        </div>
      </article>
    )}
  </section>;
}

function Annual({ year, albums, waiting }: { year: string; albums: Map<string, GalleryEntry[]>; waiting: boolean }) {
  const album = albums.get(year);
  return <>
    <header className="ex-intro">
      <h1>Godišnja <em>izložba</em><span>.</span></h1>
      <p>{album ? 'Odaberi kadar za svoj ekran ili otvori autorovu izložbu. Fotografije su poredane po datumu objave.'
        : 'Razgledaj fotografije po godini objave.'}</p>
    </header>
    <div className="ex-year-line">
      <nav aria-label="Godina objave">
        {Array.from(albums.keys(), item => <Link key={item} to={yearPath(item)}
          aria-current={item === year ? 'page' : undefined}>{item}.</Link>)}
      </nav>
      {album && <ShareAction path={yearPath(year)} title={'Godišnja izložba ' + year + '.'}
        label="Podijeli izložbu" text={'Zadar na ekranu · Izložba pozadina objavljenih ' + year + '. godine.'} />}
    </div>
    {album ? <Works shots={album} annual /> : !waiting && <p role="status" className="ex-status">Za tu godinu nema objavljenih fotografija.</p>}
  </>;
}

export default function Izlozbe() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { shots, gift, archive, isLoading, isError, refetch } = useWallpapers();
  const groups = exhibitions(shots);
  const { albums, spotlight } = exhibitionCalendar(shots);
  const year = !slug && params.get('godina');
  const annual = year && albums.has(year);
  // Don't replace an unavailable profile with a sample shot or assume the author has no work.
  const profile = slug && (groups.get(slug) ?? (!isLoading && !isError ? preparedProfile(slug) : undefined));
  const missing = slug && !profile;
  const index = !slug && groups.size > 0;
  const path = profile ? profile.path : annual ? yearPath(year) : '/autori';
  return <>
    <PageSEO title={profile ? profile.author + ' · Autorski kutak | ZadarIQ'
      : annual ? 'Godišnja izložba ' + year + '. · ZadarIQ' : 'Autorski kutak · Izložbe fotografija | ZadarIQ'}
      path={path} description={profile && !profile.shots.length ? profile.author + ' · Autorski kutak na ZadarIQ-u.' :
        'Razgledaj izložbe zadarskih fotografija. Preuzmi potpisanu pozadinu za računalo ili mobitel, besplatno i bez prijave.'} />
    {(missing || (profile && !profile.shots.length) || (year && !annual)) && <Helmet><meta name="robots" content="noindex" /></Helmet>}
    <main className="iq-wrap ex-page" lang="hr">
      <nav className="ex-navigation" aria-label="Autorski kutak">
        <Link to={slug || year ? '/autori' : '/pozadine'}><ArrowLeft size={17} />{slug || year ? 'Svi autori' : 'Sve pozadine'}</Link>
        <Link to="/autori/prijava"><Camera size={17} />Prijava za autore</Link>
      </nav>
      {isError && <p className="ex-status" role="status">Dio izložbi trenutačno nije dostupan.
        <button type="button" onClick={()=>refetch()}>Pokušaj ponovno</button>
      </p>}
      {index && (year
        ? <Annual albums={albums} year={year} waiting={isLoading || isError} />
        : <Index shows={Array.from(groups.values())} latestYear={albums.keys().next().value} feature={spotlight} />)}
      {profile && <>
        <Artist show={profile} feature={spotlight} />
        {profile.shots.length > 0 && <Works shots={profile.shots} gift={archive ? undefined : gift?.id} />}
      </>}
      {!index && !profile && !isError && (isLoading
        ? <p className="ex-status" role="status">Otvaram izložbu…</p>
        : <h1 className="ex-status">{slug ? 'Izložba nije dostupna.' : 'Još nema objavljenih izložbi.'}</h1>)}
      {(slug || year) && <div className="ex-end"><Link to="/pozadine">Sve pozadine <ArrowRight size={17}/></Link></div>}
    </main>
    <Footer />
  </>;
}
