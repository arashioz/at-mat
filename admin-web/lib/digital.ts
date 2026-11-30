import type { IconName } from '../components/AdminIcon';
export const DIGITAL_SECTIONS: readonly { slug: string; title: string; label: string; description: string; icon: IconName }[] = [
  { slug: 'seo', title: 'SEO Dashboard', label: 'عملکرد جست‌وجو', description: 'جایگاه کلمات، سلامت فنی و عملکرد محتوا در موتورهای جست‌وجو.', icon: 'search' },
  { slug: 'geo', title: 'GEO Dashboard', label: 'حضور در پاسخ‌های هوش مصنوعی', description: 'بررسی دیده‌شدن و ارجاع به ات‌مت در موتورهای پاسخ‌گو.', icon: 'spark' },
  { slug: 'social', title: 'Social', label: 'شبکه‌های اجتماعی', description: 'نمای کلی محتوا، تعامل و عملکرد کانال‌های اجتماعی برند.', icon: 'globe' },
  { slug: 'share-of-voice', title: 'Share of Voice', label: 'سهم صدا', description: 'مقایسهٔ حضور و گفت‌وگو پیرامون برند در فضای دیجیتال.', icon: 'signal' },
];
