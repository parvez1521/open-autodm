import { PublishModule } from '@/components/publish/PublishModule';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Publish | Open AutoDM',
};

export default function PublishPage() {
  return <PublishModule />;
}
