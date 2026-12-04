import { Suspense } from 'react';
import OpportunitiesScreen from '@/screens/OpportunitiesScreen';
export { opportunitiesMetadata as metadata } from '@/config/pageMetadata';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f6fbfa] dark:bg-[#051411] flex items-center justify-center">Loading...</div>}>
      <OpportunitiesScreen />
    </Suspense>
  );
}