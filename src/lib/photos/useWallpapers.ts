import { useQuery } from '@tanstack/react-query';
import { getGallery } from './client';
import { weeklySelection } from './weekly';
import { launchPhotos } from './collection';

export function useWallpapers() {
  const {data=[],isLoading,isError,refetch} = useQuery({
    queryKey:['pozadine'], queryFn:getGallery, refetchOnWindowFocus:'always',
    staleTime:30000, refetchInterval:60000, retry:1,
  });
  return {...weeklySelection([...launchPhotos,...data],new Date()), isLoading, isError, refetch};
}
