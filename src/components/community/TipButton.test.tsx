import { describe, it, vi, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TipButton } from './TipButton';
import { supabase } from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:vi.fn()}}));
const rpc=vi.mocked(supabase.rpc);
describe('Dojava vodiču',()=>{
  beforeEach(()=>{rpc.mockReset();});
  it('ne izdaje lažnu potvrdu i ponavlja istu dojavu s istom oznakom',async()=>{
    rpc.mockRejectedValueOnce(new Error('offline'));
    rpc.mockResolvedValueOnce({data:true,error:null} as Awaited<ReturnType<typeof rpc>>);
    render(<TipButton topic="marenda" label="Javi" subject="Stil" />);
    fireEvent.click(screen.getByText('Javi'));
    fireEvent.change(screen.getByLabelText(/Što se nudi/),{target:{value:'Nova ponuda'}});
    fireEvent.click(screen.getByText('Pošalji uredništvu'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Nemamo potvrdu');
    expect(screen.queryByText(/stigla uredništvu/)).toBeNull();
    fireEvent.click(screen.getByText('Pošalji uredništvu'));
    expect(await screen.findByText(/stigla uredništvu/)).toBeVisible();
    expect(rpc.mock.calls[0]).toEqual(rpc.mock.calls[1]);
    expect(rpc.mock.calls[0][1]).toMatchObject({p_subject:'Stil',p_topic:'marenda',p_message:'Nova ponuda'});
  });
});
