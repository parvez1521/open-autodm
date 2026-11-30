import { PublishClient } from '@/components/publish/PublishClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Publish | Open AutoDM',
};

export default function PublishPage() {
  return <PublishClient />;
}
