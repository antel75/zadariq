import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type Ownership = Pick<Tables<'business_ownership'>, 'id' | 'business_id' | 'verified' | 'verification_level'>;
export type Offer = Tables<'business_offers'>;

export async function currentOwner(id: string, owner: string) {
  const { data,error } = await supabase.from('business_ownership').select('id, business_id, verified, verification_level')
    .eq('business_id',id).eq('owner_user_id',owner).eq('verified',true).maybeSingle();
  if (error) throw error;
  return data;
}
