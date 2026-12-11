import { campaignChannelLabels, type CampaignChannel, type CampaignStatus } from '../../../backend/src/common/campaigns';

export type CampaignFilters = { q?: string; status?: CampaignStatus; channel?: CampaignChannel; page?: number };

export function campaignUrl({ q, status, channel, page }: CampaignFilters) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (channel) params.set('channel', channel);
  if (page && page > 1) params.set('page', String(page));
  return '/campaigns' + (params.size ? '?' + params : '');
}

const date = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'UTC' });
const number = new Intl.NumberFormat('fa-IR', { maximumSignificantDigits: 16 });

export const campaignChannelsText = (channels: CampaignChannel[]) => channels.map(channel => campaignChannelLabels[channel]).join('، ') || 'تعیین نشده';
export const campaignDate = (value: string) => date.format(new Date(value + 'T00:00:00Z'));
export const campaignNumber = (value: number | null) => value === null ? 'ثبت نشده' : number.format(value);
export const campaignBudget = (value: number | null) => value === null ? 'ثبت نشده' : campaignNumber(value) + ' ریال';

export function campaignSchedule(start: string | null, end: string | null) {
  if (start && end) return campaignDate(start) + ' تا ' + campaignDate(end);
  if (start) return 'از ' + campaignDate(start);
  if (end) return 'تا ' + campaignDate(end);
  return 'تعیین نشده';
}
