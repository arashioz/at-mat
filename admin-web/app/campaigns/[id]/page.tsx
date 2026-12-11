import { CampaignScreen } from '../CampaignScreen';

export default function CampaignDetailPage({ params }: { params: { id: string } }) {
  return <CampaignScreen id={params.id} />;
}
