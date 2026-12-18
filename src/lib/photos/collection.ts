// Both photographs were released together. Keep the lead photograph first on ties.
export const launchPhotos=[
  {id:'protiv-vjetra',title:'Protiv vjetra',story:'Galeb u niskom letu nad morem boje žada.'},
  {id:'kad-zapuse-jugo',title:'Kad zapuše jugo',story:'Krošnje se povijaju, a valovi prelaze preko šetnice.'},
].map(item=>({
  ...item,author:'ZadarIQ',portfolio:null,publishedAt:'2026-12-18T19:34:00+01:00',
  mobile:'/pozadine/'+item.id+'-mobitel.jpg',desktop:'/pozadine/'+item.id+'-racunalo.jpg',
  preview:'/pozadine/'+item.id+'-preview.jpg',portrait:'/pozadine/'+item.id+'-portrait.jpg',
}));

export function photoPath(id:string) {
  return launchPhotos.some(p=>p.id===id) ? '/pozadine/'+id : '/pozadine?id='+encodeURIComponent(id);
}
