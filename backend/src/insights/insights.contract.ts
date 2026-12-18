export const INSIGHT_KEYS = ['articles', 'recipes', 'comments', 'site-users', 'products', 'sales-outlets', 'customers', 'collaboration', 'library', 'campaigns'] as const;
export type InsightKey = typeof INSIGHT_KEYS[number];
export type InsightMetric = { key: string; label: string; value: number; suffix?: string; tone?: 'attention' | 'positive'; href?: string };
export type SectionInsight = { key: InsightKey; title: string; href: string; metrics: InsightMetric[]; samples: number; hint?: string };
export type WorkPriority = { key: string; title: string; description: string; count: number; href: string; tone: 'attention' | 'neutral' };
export type RecentActivity = { id: string; title: string; description: string; at: string; href: string; isSample: boolean };
export type OverviewSnapshot = { generatedAt: string; sections: SectionInsight[]; priorities: WorkPriority[]; recent: RecentActivity[]; unavailable: InsightKey[] };
