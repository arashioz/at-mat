import { Role } from '../common/enums/role.enum';
import type { AssistantMessage, AssistantSource } from './assistant.contract';
const admins = [Role.ADMIN, Role.SUPER_ADMIN];
const sales = [...admins, Role.SALES_MANAGER, Role.MARKETER, Role.DISTRIBUTION_AGENT];
export const ASSISTANT_TOOLS: (AssistantSource & { roles: readonly Role[]; feature?: string })[] = [
  { id: 'overview', label: 'نمای کلی', description: 'وضعیت بخش‌ها و کارهای نیازمند رسیدگی', href: '/dashboard', roles: Object.values(Role) },
  { id: 'products', label: 'محصولات', description: 'کاتالوگ، قیمت و موجودی ثبت‌شده', href: '/products', roles: sales, feature: 'erp.products' },
  { id: 'comments', label: 'دیدگاه‌ها', description: 'صف بررسی نظرات اعضا و مهمان‌ها', href: '/comments', roles: admins },
  { id: 'members', label: 'کاربران سایت', description: 'خلاصهٔ حساب‌ها و دسترسی به پروندهٔ کاربر', href: '/site-users', roles: admins },
  { id: 'content', label: 'محتوا', description: 'مقالات، رسپی‌ها و وضعیت انتشار', href: '/articles', roles: admins },
  { id: 'outlets', label: 'مراکز فروش', description: 'فروشگاه‌ها، مراکز پخش و محصولات هر مرکز', href: '/sales-outlets', roles: sales },
  { id: 'customers', label: 'مشتریان', description: 'فهرست و وضعیت مشتریان', href: '/customers', roles: [...admins, Role.SALES_MANAGER, Role.MARKETER], feature: 'crm.customers' },
  { id: 'collaboration', label: 'درخواست‌ها و بازخوردها', description: 'پاسخ‌های تازهٔ فرم‌های سایت', href: '/collaboration', roles: admins },
  { id: 'media', label: 'رسانه‌ها', description: 'فهرست فایل‌های ثبت‌شده در کتابخانه', href: '/library', roles: admins },
  { id: 'brand', label: 'هویت برند', description: 'ساختار و فصل‌های برند بوک', href: '/brand-book', roles: admins },
  { id: 'campaigns', label: 'کمپین‌ها', description: 'وضعیت، زمان‌بندی و کانال‌های کمپین‌های بازاریابی', href: '/campaigns', roles: admins },
];
export function assistantSources(role: Role, features: Record<string, boolean>) {
  return ASSISTANT_TOOLS.filter(tool => tool.roles.includes(role) && (role === Role.SUPER_ADMIN || !tool.feature || features[tool.feature] !== false)).map(({ roles: _roles, feature: _feature, ...tool }) => tool);
}
export function planAssistantSources(text: string, scope: string): string[] {
  if (scope !== 'all') return [scope];
  const normalized = text.replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  const terms: [string, RegExp][] = [ ['campaigns', /کمپین|پویش|campaign/i], ['products', /محصول|قیمت|موجودی|کاتالوگ/], ['comments', /دیدگاه|کامنت|نظر|تأیید|تایید/], ['members', /کاربر|عضو|گفتگو|پروفایل|علاقه/], ['content', /مقاله|رسپی|محتوا|انتشار|پیش‌نویس/], ['outlets', /فروشگاه|مرکز پخش|مراکز|کجا.*فروش/], ['customers', /مشتری/], ['collaboration', /همکاری|استخدام|نمایندگی/], ['media', /عکس|تصویر|رسانه|فایل/], ['brand', /برند[‌ ]?بوک|هویت برند|لحن برند/] ];
  const matches = terms.filter(([, pattern]) => pattern.test(normalized)).map(([id]) => id);
  return matches.length ? matches.slice(0, 3) : ['overview'];
}
// Recheck saved reports on every read: a role or feature change also revokes old reports.
export function projectAssistantMessages(messages: AssistantMessage[], allowed: readonly string[]): AssistantMessage[] {
  return messages.map(message => {
    if (!message.result) return message;
    const required = message.result.sources.some(source => source.id === 'overview')
      ? message.result.accessSources ?? ['__unknown_permissions__']
      : message.result.sources.map(source => source.id);
    if (required.every(id => allowed.includes(id))) return message;
    const { result: _result, ...safe } = message;
    return { ...safe, text: 'دسترسی این حساب تغییر کرده است. گزارش قبلی دیگر قابل نمایش نیست؛ درخواست تازه‌ای با منابع مجاز ثبت کنید.' };
  });
}
