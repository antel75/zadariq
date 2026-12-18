import { Map } from 'lucide-react';
import { Link } from 'react-router-dom';

// One map for both entry points keeps markers, navigation, attribution and status consistent.
export function EvChargersMap({ id }: {id?: string}) {
  const params = new URLSearchParams({layer:'ev',view:'map'});
  if (id) params.set('id',id);
  return <Link to={'/radar?' + params} className="ev-map">
    <Map size={17} aria-hidden />{id ? 'Na karti' : 'Karta punionica'}
  </Link>;
}
