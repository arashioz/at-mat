import { notFound } from 'next/navigation';
import { getKitchenChatAssets } from '@/features/kitchen/chat-assets';
import { KitchenChat } from '@/features/kitchen/kitchen-chat';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'گفتگو با همراه آشپزی', robots: { index: false, follow: false } };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ embedded?: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) notFound();
  const [assets, query] = await Promise.all([getKitchenChatAssets(), searchParams]);
  return <KitchenChat key={id} {...assets} id={id} embedded={query.embedded === '1'} />;
}
