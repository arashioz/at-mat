import { redirect } from 'next/navigation';
import { campaignChannels, campaignStatuses } from '../../../backend/src/common/campaigns';
import { CampaignWorkspace } from './CampaignWorkspace';

export default function CampaignsPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  if (searchParams.new === '1') redirect('/campaigns/new');

  const rawPage = typeof searchParams.page === 'string' ? Number(searchParams.page) : 1;
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 && rawPage <= 10_000 ? rawPage : 1;
  return <CampaignWorkspace filters={{
    q: typeof searchParams.q === 'string' ? searchParams.q.trim().slice(0, 120) : undefined,
    status: campaignStatuses.find(status => status === searchParams.status),
    channel: campaignChannels.find(channel => channel === searchParams.channel),
    page,
  }} />;
}
