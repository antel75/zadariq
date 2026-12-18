import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface PollOption {
  id: string;
  text: string;
  votes: number;
  percent: number;
}

interface Poll {
  id: string;
  question_text: string;
  context_type: string;
  context_key: string;
  options: PollOption[];
  total_votes: number;
}

// A per-poll random vote token avoids deriving a fingerprint from device characteristics.
function getVoteToken(id: string) {
  const key='daily_poll_token_'+id;
  const token=localStorage.getItem(key) || crypto.randomUUID();
  localStorage.setItem(key,token);
  return token;
}

const VOTE_KEY = 'daily_poll_voted_';

export function useDailyPoll() {
  const [poll, setPoll] = useState<Poll | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState(false);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [voteFailed,setVoteFailed]=useState(false);

  const fetchPoll = useCallback(async () => {
    try {
      // Local and preview builds share the live database. Opening them must not generate a poll.
      if (import.meta.env.PROD && ['www.zadariq.city', 'zadariq.city'].includes(window.location.hostname)) {
        await supabase.functions.invoke('generate-daily-poll');
      }

      // Then fetch active poll via query param
      const { data } = await supabase.functions.invoke('daily-poll', {
        body: null,
        headers: { 'Content-Type': 'application/json' },
      });

      if (data?.poll) {
        setPoll(data.poll);
        // Check if already voted
        const stored = localStorage.getItem(VOTE_KEY + data.poll.id);
        if (stored) {
          setVoted(true);
          setVotedOptionId(stored);
        }
      }
    } catch (e) {
      console.error('Poll fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPoll();
  }, [fetchPoll]);

  const vote = useCallback(async (optionId: string) => {
    if (!poll || voted || submitting) return;
    setSubmitting(true);
    setVoteFailed(false);

    try {
      const fingerprint = getVoteToken(poll.id);
      const { data, error } = await supabase.functions.invoke('daily-poll', {
        body: {
          action: 'vote',
          option_id: optionId,
          poll_id: poll.id,
          fingerprint_hash: fingerprint,
        },
      });

      // Handle edge function returning error in body
      if (data?.error === 'already_voted') {
        setVoted(true);
        setVotedOptionId(localStorage.getItem(VOTE_KEY+poll.id));
        return;
      }

      if (error || !data?.success || !data.options) throw new Error('Unconfirmed');

      if (data?.success && data.options) {
        setPoll(prev => prev ? { ...prev, options: data.options, total_votes: data.total_votes } : prev);
        setVoted(true);
        setVotedOptionId(optionId);
        localStorage.setItem(VOTE_KEY + poll.id, optionId);
      }
    } catch {
      setVoteFailed(true);
    } finally {
      setSubmitting(false);
    }
  }, [poll, voted, submitting]);

  return { poll, loading, voted, votedOptionId, submitting, vote, voteFailed };
}
