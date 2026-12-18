
export type GalleryEntry = {
  id:string; title:string; story:string; author:string; portfolio:string|null;
  desktop:string|null; mobile:string|null; publishedAt:string; illustration?:boolean;
  preview?:string; portrait?:string;
};
export type ReviewEntry = GalleryEntry & { status:'pending'|'published'; hasMobile:boolean; hasDesktop:boolean };
export type StudioData = {
  author:string; username:string;
  photos:{id:string;title:string;status:'pending'|'published'|'withdrawn';mobile:string|null;desktop:string|null;publishedAt:string|null}[];
};

async function request<T>(action:string, data?:Record<string,unknown>):Promise<T> {
  const res = await fetch('/api/photos?action='+action, {
    method: data?'POST':'GET', cache:'no-store', credentials:'same-origin',referrerPolicy:'origin',
    ...(data ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {}),
  });
  if(!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
    if(res.status===401) throw Error('Provjeri pozivnicu ili podatke za prijavu. Pozivnica vrijedi samo za prvi pristup.');
    if(res.status===429) throw Error('Previše pokušaja. Pokušaj ponovo za pet minuta.');
    if(res.status===413) throw Error('Slike su prevelike. Odaberi manju fotografiju.');
    throw Error('Usluga trenutačno nije dostupna. Pokušaj ponovno za nekoliko minuta.');
  }
  return res.json();
}
export const getGallery=()=>request<GalleryEntry[]>('gallery');
export const getStudio=()=>request<StudioData|null>('studio');
export const redeemInvite=(code:string,password:string)=>request<StudioData>('login',{code,password});
export const logoutStudio=()=>request<void>('logout',{});
export const withdrawPhoto=(id:string)=>request<void>('withdraw',{id});
function base64(file:Blob):Promise<string>{
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(Error('Slika se ne može pročitati.'));
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.readAsDataURL(file);
  });
}
export async function submitPhoto(item:{title:string;story:string;portfolio:string;mobile:Blob|null;desktop:Blob|null;consent:boolean}){
  const [mobile,desktop]=await Promise.all([item.mobile && base64(item.mobile),item.desktop && base64(item.desktop)]);
  return request<void>('submit',{...item,mobile,desktop});
}

async function editor<T>(action:string, data:Record<string,string>):Promise<T> {
  const {supabase}=await import('@/integrations/supabase/client');
  const {data:{session}}=await supabase.auth.getSession();
  if(!session)throw Error('Prijavi se kao urednik.');
  const res=await fetch('/api/photos?action='+action,{method:'POST',cache:'no-store',referrerPolicy:'origin',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify(data)});
  if(!res.ok)throw Error('Urednički pregled nije uspio.');
  return res.json();
}
export async function reviewList():Promise<ReviewEntry[]> {
  const list=await editor<ReviewEntry[]>('review',{});
  const urls:string[]=[];
  try {
    for(const entry of list) {
      if (entry.status !== 'pending') continue;
      for(const format of ['mobile','desktop'] as const) {
        if (!(format==='mobile' ? entry.hasMobile : entry.hasDesktop)) continue;
        const image=await editor<string>('preview',{id:entry.id,format});
        const bytes=Uint8Array.from(atob(image),c=>c.charCodeAt(0));
        entry[format]=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
        urls.push(entry[format]);
      }
    }
    return list;
  } catch(e){urls.forEach(u=>URL.revokeObjectURL(u));throw e;}
}
export const moderatePhoto=(id:string,status:'published'|'withdrawn')=>editor<void>('moderate',{id,status});
