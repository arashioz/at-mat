export type { KitchenMessage, KitchenRecipe, KitchenReply } from '../../../../backend/src/kitchen/kitchen.types';
import type { KitchenMessage, KitchenRecipe } from '../../../../backend/src/kitchen/kitchen.types';
export type Member = { id: string; name: string; guest: boolean; email: string; phone: string; city: string; bio: string };
export type FavoriteRecipe = { id: string; slug: string; title: string; available: boolean; createdAt: string };
export type FavoritePage = { items: FavoriteRecipe[]; total: number; pageSize: number };
export type Session = { user: Member | null; mode: 'catalog' | 'model' };
export type Conversation = { id: string; title: string; messages: KitchenMessage[]; updatedAt: string; pending: boolean };
export type ConversationSummary = Pick<Conversation, 'id' | 'title' | 'updatedAt'>;
export type SavedRecipe = { id: string; conversationId: string; messageId: string; recipe: KitchenRecipe; createdAt: string };
