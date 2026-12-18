import { supabase } from '@/integrations/supabase/client';
export type Topic = 'izlet'|'marenda'|'radar'|'mjesto'|'dogadaj'|'otkrice';
type Tip = { id: string; topic: Topic; name: string; message: string; url: string };
export async function submitTip(tip: Tip) {
  const { data, error } = await supabase.rpc('send_guide_tip', {
    p_ticket: tip.id, p_topic: tip.topic, p_subject: tip.name, p_message: tip.message, p_url: tip.url || null,
  });
  if (error || typeof data !== 'boolean') throw new Error('Dojava nije potvrđena');
  return data;
}
