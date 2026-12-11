export const campaignStatuses = ['draft', 'planned', 'active', 'completed', 'archived'] as const;
export type CampaignStatus = typeof campaignStatuses[number];

export const campaignStatusLabels: Record<CampaignStatus, string> = {
  draft: 'پیش‌نویس', planned: 'برنامه‌ریزی‌شده', active: 'در حال اجرا', completed: 'پایان‌یافته', archived: 'بایگانی‌شده',
};

export const campaignChannels = ['website', 'instagram', 'retail', 'email', 'sms', 'partners', 'other'] as const;
export type CampaignChannel = typeof campaignChannels[number];

export const campaignChannelLabels: Record<CampaignChannel, string> = {
  website: 'وب‌سایت', instagram: 'اینستاگرام', retail: 'مراکز فروش', email: 'ایمیل', sms: 'پیامک',
  partners: 'همکاران تجاری', other: 'سایر کانال‌ها',
};

export type CampaignBrief = {
  title: string;
  objective: string;
  audience: string;
  message: string;
  notes: string;
  status: CampaignStatus;
  channels: CampaignChannel[];
  startsOn: string | null;
  endsOn: string | null;
  budget: number | null;
  indicator: string;
  target: number | null;
  actual: number | null;
};

export type CampaignRecord = CampaignBrief & { _id: string; revision: number; createdAt: string; updatedAt: string };
export type CampaignListItem = Pick<CampaignRecord, '_id' | 'title' | 'objective' | 'status' | 'channels' | 'startsOn' | 'endsOn' | 'budget'>;
export type CampaignList = {
  items: CampaignListItem[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<CampaignStatus, number>;
};
