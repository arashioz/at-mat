export const ASSISTANT_SCOPES = ['all', 'overview', 'products', 'comments', 'members', 'content', 'outlets', 'customers', 'collaboration', 'media', 'brand', 'campaigns'] as const;
export type AssistantScope = typeof ASSISTANT_SCOPES[number];
export type AssistantSource = { id: Exclude<AssistantScope, 'all'>; label: string; description: string; href: string };
export type AssistantCheck = { id: string; label: string; status: 'completed' | 'unavailable'; durationMs: number };
export type AssistantResult = { title: string; summary: string; blocks: { title: string; rows: { label: string; value: string; href?: string; isSample?: boolean }[] }[]; sources: AssistantSource[]; checks: AssistantCheck[]; suggestions: string[]; mode: 'reporting'; accessSources?: string[] };
export type AssistantMessage = { id: string; requestId: string; role: 'user' | 'assistant'; text: string; createdAt: string; scope?: AssistantScope; result?: AssistantResult };
