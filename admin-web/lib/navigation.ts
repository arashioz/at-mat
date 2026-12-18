import type { Role } from './api';
import type { IconName } from '../components/AdminIcon';

export const NAV_GROUPS = [
  { id: 'workspace', label: 'میز کار' },
  { id: 'marketing', label: 'برند و بازاریابی' },
  { id: 'content', label: 'محتوا و سایت' },
  { id: 'operations', label: 'فروش و عملیات' },
  { id: 'account', label: 'حساب و تنظیمات' },
] as const;

export type NavGroup = (typeof NAV_GROUPS)[number]['id'];

type NavItem = {
  href: string; label: string; short?: string; icon: IconName; description: string;
  group: NavGroup;
  roles?: readonly Role[]; feature?: string;
};

export const ADMIN_ROLES: readonly Role[] = ['admin', 'super_admin'];
export const CUSTOMER_EDITORS: readonly Role[] = [...ADMIN_ROLES, 'sales_manager'];
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/dashboard', label: 'پیشخوان', icon: 'home', group: 'workspace', description: 'نمای کلی میز کار' },
  { href: '/assistant', label: 'دستیار هوشمند', icon: 'spark', group: 'workspace', roles: ADMIN_ROLES, description: 'گفتگو، بررسی داده‌های سامانه و گزارش با ارجاع به منابع' },
  { href: '/campaigns', label: 'کمپین‌ها', icon: 'campaign', group: 'marketing', roles: ADMIN_ROLES, description: 'برنامه‌ریزی، اجرا و پیگیری کمپین‌های بازاریابی' },
  { href: '/brand-book', label: 'برندبوک', icon: 'book', group: 'marketing', roles: ADMIN_ROLES, description: 'راهنمای هویت، لحن و دارایی‌های ات‌مت' },
  { href: '/digital', label: 'داشبورد دیجیتال', short: 'دیجیتال', icon: 'chart', group: 'marketing', roles: ADMIN_ROLES, description: 'SEO، GEO، شبکه‌های اجتماعی و سهم صدا' },
  { href: '/studio', label: 'استودیو محتوا', short: 'استودیو', icon: 'studio', group: 'content', roles: ADMIN_ROLES, description: 'فضای تولید و آماده‌سازی محتوای ات‌مت' },
  { href: '/articles', label: 'مقالات', icon: 'article', group: 'content', roles: ADMIN_ROLES, description: 'نوشتن، ویرایش و انتشار در مجلهٔ ات‌مت' },
  { href: '/recipes', label: 'رسپی‌ها', icon: 'recipe', group: 'content', roles: ADMIN_ROLES, description: 'مدیریت دستور پخت، عکس‌ها و اطلاعات هر رسپی' },
  { href: '/comments', label: 'دیدگاه‌ها', icon: 'chat', group: 'content', roles: ADMIN_ROLES, description: 'بررسی و تأیید نظرات اعضا و مهمان‌ها' },
  { href: '/library', label: 'کتابخانهٔ رسانه', short: 'رسانه‌ها', icon: 'media', group: 'content', roles: ADMIN_ROLES, description: 'انتخاب و بارگذاری تصاویر سایت' },
  { href: '/sales-outlets', label: 'مراکز فروش', icon: 'location', group: 'operations', roles: [...CUSTOMER_EDITORS, 'marketer', 'distribution_agent'], description: 'فروشگاه‌ها، مراکز پخش و محصولات قابل عرضه روی نقشه' },
  { href: '/site-users', label: 'کاربران سایت', icon: 'account', group: 'operations', roles: ADMIN_ROLES, description: 'پروفایل، گفتگوها و رسپی‌های مورد علاقهٔ کاربران' },
  { href: '/customers', label: 'مشتریان', icon: 'customers', group: 'operations', roles: [...CUSTOMER_EDITORS, 'marketer'], feature: 'crm.customers', description: 'فهرست و ثبت اطلاعات مشتریان' },
  { href: '/products', label: 'محصولات', icon: 'products', group: 'operations', roles: [...ADMIN_ROLES, 'sales_manager', 'marketer', 'distribution_agent'], feature: 'erp.products', description: 'فهرست کالاها، قیمت و موجودی' },
  { href: '/collaboration', label: 'درخواست‌ها و بازخوردها', icon: 'inbox', group: 'operations', roles: ADMIN_ROLES, description: 'همکاری، رضایت مشتری و انتقادات و پیشنهادات' },
  { href: '/account', label: 'حساب کاربری', short: 'حساب', icon: 'account', group: 'account', description: 'مشخصات حساب و تغییر رمز عبور' },
  { href: '/super-admin', label: 'دسترسی‌ها', icon: 'lock', group: 'account', roles: ['super_admin'], description: 'فعال یا غیرفعال کردن امکانات پنل' },
];

export function canOpen(item: NavItem, role: Role, features: Record<string, boolean>) {
  return (!item.roles || item.roles.includes(role)) && (!item.feature || features[item.feature] !== false);
}

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function activeNavigationItem(pathname: string) {
  return NAV_ITEMS.filter(item => isActivePath(pathname, item.href)).sort((a, b) => b.href.length - a.href.length)[0];
}

export function quickNavigation(role: Role, features: Record<string, boolean>) {
  return ['/dashboard', '/products', '/articles', '/recipes', '/sales-outlets', '/customers']
    .flatMap(href => NAV_ITEMS.filter(item => item.href === href && canOpen(item, role, features)))
    .slice(0, 4);
}
