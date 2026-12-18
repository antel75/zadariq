import walk from '@/data/walk.json';
import { mapLink, validPoint } from '@/lib/locations/navigation';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/contexts/LanguageContext';
import { ArrowLeft, ArrowRight, Check, Clock, Compass, Lightbulb, MapPin, Medal, Navigation, Star } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { GuideLink, OutingHeading, OutingStatus } from '@/components/outings/OutingGuide';
import { supabase } from '@/integrations/supabase/client';

interface Quest {
  id: string;
  title: Record<string, string>;
  description: Record<string, string> | null;
  duration_minutes: number | null;
  total_points: number;
  availability: string;
  active: boolean;
}

interface Checkpoint {
  id: string;
  quest_id: string;
  order_num: number;
  lat: number;
  lng: number;
  landmark?: string;
  radius_outer: number;
  radius_inner: number;
  story: Record<string, string> | null;
  local_tip: Record<string, string> | null;
  challenge_type: string;
  challenge_question: Record<string, string> | null;
  challenge_options: Record<string, string[]> | null;
  challenge_correct: string | null;
  points: number;
}

type QuestState = 'idle' | 'active' | 'checkpoint' | 'completed';

const SCORE_THRESHOLDS = [
  { min: 90, title: { en: 'The Zadran', hr: 'The Zadran' }, desc: { en: 'You know the stories behind the streets.', hr: 'Otkrio si priče zadarskih ulica.' } },
  { min: 70, title: { en: 'The Local', hr: 'The Local' }, desc: { en: 'Most tourists never get this far. You did.', hr: 'Većina turista nikad ne dođe ovdje. Ti jesi.' } },
  { min: 0,  title: { en: 'The Wanderer', hr: 'The Wanderer' }, desc: { en: 'You\'ve seen Zadar. Come back to feel it.', hr: 'Vidio si Zadar. Vrati se da ga osjetiš.' } },
];

function getSessionId(): string {
  let sid = localStorage.getItem('quest_session_id');
  if (!sid) { sid = crypto.randomUUID(); localStorage.setItem('quest_session_id', sid); }
  return sid;
}


function getDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}


export default function ZadarQuest() {
  const { language: lang } = useLanguage();
  const hr = lang === 'hr';
  const { data: quests = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['active-quests'],
    queryFn: async () => {
      const { data, error } = await supabase.from('quests').select('*').eq('active', true);
      if (error) throw error;
      return data as Quest[];
    },
  });
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
  const [currentCpIndex, setCurrentCpIndex] = useState(0);
  const [questState, setQuestState] = useState<QuestState>('idle');
  const [totalPoints, setTotalPoints] = useState(0);
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [completedCps, setCompletedCps] = useState<string[]>([]);
  const [progressId, setProgressId] = useState<string | null>(null);


  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [earned, setEarned] = useState(0);
  const cp = checkpoints[currentCpIndex];

  useEffect(() => {
    if (questState !== 'active' || !cp) return;
    if (!navigator.geolocation) {
      setLocationError(hr ? 'GPS nije dostupan na ovom uređaju.' : 'GPS is unavailable on this device.');
      return;
    }
    const watcher = navigator.geolocation.watchPosition(
      pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLocationError(null);
        setUserLocation({ lat, lng });
        if (getDistance(lat, lng, cp.lat, cp.lng) <= cp.radius_inner) setQuestState('checkpoint');
      },
      () => setLocationError(hr ? 'Omogući pristup lokaciji za nastavak igre.' : 'Allow location access to continue.'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watcher);
  }, [questState, cp, hr]);

  const startQuest = async (quest: Quest) => {
    setStarting(quest.id);
    setStartError(null);
    setSaveFailed(false);
    const { data: cps, error } = await supabase.from('quest_checkpoints').select('*').eq('quest_id', quest.id).order('order_num');
    if (error || !cps?.length) {
      setStarting(null);
      setStartError(hr ? 'Stanice trenutačno nisu dostupne. Pokušaj ponovno.' : 'Checkpoints unavailable. Try again.');
      return;
    }
    const corrected = (cps as Checkpoint[]).map(cp => {
      const match = walk[cp.id as keyof typeof walk];
      // Never undo a subsequent correction by the operator.
      if (!match || match.order !== cp.order_num || cp.lat !== match.before[0] || cp.lng !== match.before[1]) return cp;
      return {...cp,lat:match.lat,lng:match.lon,landmark:match.name,radius_inner:Math.max(cp.radius_inner,38)};
    });
    if (corrected.some(c=>!validPoint(c.lat,c.lng))) {
      setStarting(null);
      setStartError(hr?'Provjeravamo lokacije. Pokušaj kasnije.':'Locations under review. Try again later.');
      return;
    }
    setCheckpoints(corrected);
    setLocationError(null);
    setUserLocation(null);
    setAnswer('');
    setAnswerSubmitted(false);
    setProgressId(null);
    setCurrentCpIndex(0);
    setTotalPoints(0);
    setCompletedCps([]);
    try {
      const { data: prog } = await supabase.from('quest_progress').insert({
        session_id: getSessionId(), quest_id: quest.id, status: 'in_progress',
        total_points: 0, checkpoints_completed: []
      }).select().single();
      if (prog) setProgressId(prog.id);
      else setSaveFailed(true);
    } catch {
      setSaveFailed(true);
    } finally {
      setStarting(null);
      setActiveQuest(quest);
      setQuestState('active');
    }
  };

  const submitAnswer = async () => {
    if (!cp || answerSubmitted) return;
    let pts = cp.points;
    if (cp.challenge_type === 'multiple_choice' && cp.challenge_correct) {
      if (answer !== cp.challenge_correct) pts = Math.floor(cp.points * 0.5);
    }
    setTotalPoints(p => p + pts);
    setEarned(pts);
    setAnswerSubmitted(true);
    const newCompleted = [...completedCps, cp.id];
    setCompletedCps(newCompleted);
    if (progressId) {
      const { error } = await supabase.rpc('update_quest_progress', {
        p_id: progressId,
        p_session_id: getSessionId(),
        p_total_points: totalPoints + pts,
        p_checkpoints_completed: newCompleted,
      });
      if (error) setSaveFailed(true);
    }
  };

  const nextCheckpoint = () => {
    setAnswer('');
    setAnswerSubmitted(false);
    if (currentCpIndex + 1 >= checkpoints.length) {
      completeQuest();
    } else {
      setCurrentCpIndex(i => i + 1);
      setQuestState('active');
    }
  };

  const completeQuest = async () => {
    setQuestState('completed');
    if (progressId) {
      const { error } = await supabase.rpc('update_quest_progress', {
        p_id: progressId,
        p_session_id: getSessionId(),
        p_status: 'completed',
        p_completed_at: new Date().toISOString(),
        p_total_points: totalPoints,
      });
      if (error) setSaveFailed(true);
    }
  };

  const getScoreTitle = (pts: number) => SCORE_THRESHOLDS.find(t => pts >= t.min) || SCORE_THRESHOLDS[2];


  function exitQuest() {
    setQuestState('idle');
    setActiveQuest(null);
    setUserLocation(null);
  }

  const saveNotice = saveFailed && (
    <p role="status">{hr ? 'Spremanje napretka nije uspjelo.' : 'Your progress could not be saved.'}</p>
  );

  if (questState === 'completed') {
    const score = getScoreTitle(totalPoints);
    const pct = Math.round((totalPoints / (activeQuest?.total_points || 100)) * 100);
    return (
      <main className="iq-wrap outing quest-page">
        <section className="outing-card outing-empty">
          <span className="outing-icon"><Medal size={27} /></span>
          <div className="outing-kicker">{activeQuest.title[lang] || activeQuest.title.en}</div>
          <h1 className="outing-big">{score.title[lang] || score.title.en}</h1>
          <p>{score.desc[lang] || score.desc.en}</p>
          <strong className="outing-title">{totalPoints} / {activeQuest.total_points} · {pct}%</strong>
          {saveNotice}
          <button onClick={exitQuest} className="outing-cta"><ArrowLeft size={17} />{hr ? 'Natrag na igre' : 'Back to quests'}</button>
        </section>
      </main>
    );
  }

  if (activeQuest && cp) {
    const dist = userLocation ? Math.round(getDistance(userLocation.lat, userLocation.lng, cp.lat, cp.lng)) : null;
    const story = cp.story?.[lang] || cp.story?.en;
    const tip = cp.local_tip?.[lang] || cp.local_tip?.en;
    const question = cp.challenge_question?.[lang] || cp.challenge_question?.en;
    const options = cp.challenge_options?.[lang] || cp.challenge_options?.en;
    const stop = hr ? 'Stanica' : 'Checkpoint';
    return (
      <main className="iq-wrap outing quest-page">
        <button onClick={exitQuest} className="outing-link"><ArrowLeft size={17} />{hr ? 'Natrag na igre' : 'Back to quests'}</button>
        <div className="quest-progress">
          <div className="outing-row">
            <h1 className="outing-title">{activeQuest.title[lang] || activeQuest.title.en}</h1>
            <strong><Star size={16} />{totalPoints} / {activeQuest.total_points}</strong>
          </div>
          <progress value={completedCps.length} max={checkpoints.length} aria-label={hr ? 'Napredak' : 'Progress'} />
          {saveNotice}
        </div>
        {questState === 'checkpoint' ? (
          <section className="outing-card outing-body quest-challenge">
            <div className="outing-kicker">{stop} {currentCpIndex + 1} / {checkpoints.length}</div>
            {story && <p>{story}</p>}
            {tip && <aside><Lightbulb size={20} />{tip}</aside>}
            {question && <h2 className="outing-title">{question}</h2>}
            {!answerSubmitted ? (
              <>
                {cp.challenge_type === 'multiple_choice' && options?.map(opt => (
                  <button key={opt} onClick={() => setAnswer(opt)} className="quest-choice" aria-pressed={opt === answer}>{opt}</button>
                ))}
                {cp.challenge_type === 'open_text' && (
                  <input aria-label={question || (hr ? 'Odgovor' : 'Answer')} className="quest-choice"
                    placeholder={hr ? 'Upiši odgovor…' : 'Type your answer…'} value={answer} onChange={e => setAnswer(e.target.value)} />
                )}
                <button onClick={submitAnswer} disabled={cp.challenge_type !== 'button_confirm' && !answer.trim()} className="outing-cta">
                  {cp.challenge_type === 'button_confirm' ? (hr ? 'Gotovo' : 'Done') : (hr ? 'Potvrdi' : 'Submit')}<Check size={18} />
                </button>
              </>
            ) : (
              <>
                <strong role="status">+{earned} {hr ? 'bodova' : 'points'}</strong>
                <button onClick={nextCheckpoint} className="outing-cta">
                  {currentCpIndex + 1 >= checkpoints.length ? (hr ? 'Završi igru' : 'Complete quest') : (hr ? 'Sljedeća stanica' : 'Next checkpoint')}
                  <ArrowRight size={17} />
                </button>
              </>
            )}
          </section>
        ) : (
          <div className="outing-stack">
            <section className="outing-card outing-empty">
              <Compass size={36} />
              <h2>{stop} {currentCpIndex + 1} / {checkpoints.length}</h2>
              {locationError ? <p role="alert">{locationError}</p> :
                <p role="status">{dist == null ? (hr ? 'Tražim tvoju lokaciju…' : 'Locating you…')
                  : <>{dist <= cp.radius_outer && (hr ? 'Blizu si · ' : 'Almost there · ')}
                    {dist} m {hr ? 'do stanice' : 'away'}</>}</p>}
              {cp.landmark && <p>{cp.landmark}</p>}
              <a href={mapLink({name:cp.landmark||'Zadar',lat:cp.lat,lng:cp.lng,trusted:true},'search')!} target="_blank" rel="noopener noreferrer" className="outing-cta">
                <Navigation size={17} />{hr ? 'Navigacija do stanice' : 'Navigate to checkpoint'}
              </a>
            </section>
            <ol className="outing-card quest-stops">
              {checkpoints.map((c, i) => (
                <li key={c.id} aria-current={i === currentCpIndex ? 'step' : undefined}>
                  {completedCps.includes(c.id) ? <Check size={18} /> : <MapPin size={18} />}
                  <span>{stop} {i + 1}</span><strong>+{c.points}</strong>
                </li>
              ))}
            </ol>
          </div>
        )}
      </main>
    );
  }

  return (
    <>
      <PageSEO title="Zadar Quest — igra po gradu | ZadarIQ" path="/quest"
        description="Odaberi šetnju, otkrivaj priče o Zadru i skupljaj bodove odgovaranjem na pitanja na svakoj stanici." />
      <main className="iq-wrap outing">
        <OutingHeading title="Zadar Quest" motif="quest"
          caption={hr ? 'Upoznaj grad kroz šetnju, priče i pitanja.' : 'Explore the city through walks, stories and quizzes.'} />
        {isLoading || isError || !quests.length ?
          <OutingStatus loading={isLoading} retry={isError ? refetch : undefined}
            title={hr ? 'Trenutačno nema dostupnih igara.' : 'There are no quests available right now.'}>
            <GuideLink to="/znamenitosti">{hr ? 'Istraži znamenitosti' : 'Explore the sights'}</GuideLink>
          </OutingStatus>
          : (
            <div className="outing-grid outing-grid-wide">
              {quests.map(quest => (
                <article key={quest.id} className="outing-card outing-body">
                  <div className="outing-row">
                    <span className="outing-icon"><Compass size={23} /></span>
                    <div className="outing-details">
                      {quest.duration_minutes > 0 && <span><Clock size={17} />{quest.duration_minutes} min</span>}
                      <span><Star size={17} />{quest.total_points} {hr ? 'bodova' : 'points'}</span>
                    </div>
                  </div>
                  <h2 className="outing-title">{quest.title[lang] || quest.title.en}</h2>
                  <p>{quest.description?.[lang] || quest.description?.en}</p>
                  <button onClick={() => startQuest(quest)} disabled={starting !== null} className="outing-cta">
                    {starting === quest.id ? (hr ? 'Učitavanje…' : 'Loading…') : hr ? 'Započni igru' : 'Start quest'}<ArrowRight size={17} />
                  </button>
                </article>
              ))}
              <aside className="outing-body quest-help">
                <h2 className="outing-title">{hr ? 'Kako igrati?' : 'How to play'}</h2>
                <p>{hr ? 'Na mobitelu dopusti pristup lokaciji. Kada dođeš do stanice, otključat će se priča i zadatak.' :
                  'Allow location access on your phone. Each checkpoint unlocks a story and a challenge when you arrive.'}</p>
                <p>{hr ? 'Odgovori na pitanje i nastavi do sljedeće stanice. Za točan odgovor dobivaš sve bodove.' :
                  'Answer the question and walk to the next checkpoint. Correct answers earn full points.'}</p>
              </aside>
            </div>
          )}
        {startError && <p className="outing-note" role="alert">{startError}</p>}
      </main>
      <Footer />
    </>
  );
}
