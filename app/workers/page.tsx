import { WorkersSearchClient } from '@/components/WorkersSearchClient';
import { listWorkers } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function WorkersPage() {
  const initialWorkers = await listWorkers({ sort: 'trust' });
  return <WorkersSearchClient initialWorkers={initialWorkers} />;
}
