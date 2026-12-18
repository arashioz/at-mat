import { getKitchenChatAssets } from '@/features/kitchen/chat-assets';
import { KitchenChat } from '@/features/kitchen/kitchen-chat';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'همراه آشپزی ات‌مت', description: 'با مواد موجود و سلیقهٔ خودت، رسپی بعدی را پیدا کن.' };
export default async function Page({ searchParams }: { searchParams: Promise<{ embedded?: string }> }) {
  const [assets, query] = await Promise.all([getKitchenChatAssets(), searchParams]);
  return <KitchenChat {...assets} embedded={query.embedded === '1'} />;
}
