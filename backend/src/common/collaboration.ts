export const collaborationKinds = ['sales', 'employment', 'satisfaction', 'feedback'] as const;
export type CollaborationKind = typeof collaborationKinds[number];

export const collaborationLabels: Record<CollaborationKind, string> = {
  sales: 'نمایندگی فروش',
  employment: 'استخدام',
  satisfaction: 'سنجش رضایت مشتری',
  feedback: 'انتقادات و پیشنهادات',
};

export function isApplicationKind(kind: CollaborationKind): kind is 'sales' | 'employment' {
  return kind === 'sales' || kind === 'employment';
}

export const feedbackTypes = ['complaint', 'suggestion'] as const;
export type FeedbackType = typeof feedbackTypes[number];
export const feedbackLabels: Record<FeedbackType, string> = { complaint: 'انتقاد', suggestion: 'پیشنهاد' };
export const satisfactionRatings = [1, 2, 3, 4, 5] as const;

export const employmentAreas = [
  'فروش و بازاریابی',
  'تولید و کنترل کیفیت',
  'انبار و توزیع',
  'امور اداری و مالی',
  'سایر حوزه‌ها',
] as const;
