import { ForbiddenException, Injectable } from '@nestjs/common';
import type { UserDocument } from '../users/schemas/user.schema';
import { InsightsService } from '../insights/insights.service';
import { FeaturesService } from '../features/features.service';
import { ProductsService } from '../products/products.service';
import { SiteUsersService } from '../site-users/site-users.service';
import { CommentsService } from '../comments/comments.service';
import { SalesOutletsService } from '../sales-outlets/sales-outlets.service';
import { CustomersService } from '../customers/customers.service';
import { CollaborationService } from '../collaboration/collaboration.service';
import { ArticlesService } from '../articles/articles.service';
import { RecipesService } from '../recipes/recipes.service';
import { StorageService } from '../storage/storage.service';
import { BrandBookService } from '../brand-book/brand-book.service';
import { collaborationLabels } from '../common/collaboration';
import { campaignChannelLabels, campaignStatuses, campaignStatusLabels } from '../common/campaigns';
import { CampaignsService } from '../campaigns/campaigns.service';
import { assistantSources, planAssistantSources } from './assistant.policy';
import type { AssistantResult, AssistantScope, AssistantSource } from './assistant.contract';
const number = (value: number) => value.toLocaleString('fa-IR');
type Block = AssistantResult['blocks'][number];
@Injectable()
export class AssistantToolsService {
  constructor(private insights: InsightsService, private features: FeaturesService, private products: ProductsService, private members: SiteUsersService, private comments: CommentsService, private outlets: SalesOutletsService, private customers: CustomersService, private collaboration: CollaborationService, private articles: ArticlesService, private recipes: RecipesService, private storage: StorageService, private brand: BrandBookService, private campaigns: CampaignsService) {}
  async capabilities(user: UserDocument) { return { mode: 'reporting' as const, sources: assistantSources(user.role, await this.features.getEnabledMap(user)), canWrite: false }; }
  private async read(source: AssistantSource, user: UserDocument): Promise<Block[]> {
    switch (source.id) {
      case 'overview': {
        const result = await this.insights.snapshot(user);
        return [{ title: 'کارهای نیازمند رسیدگی', rows: result.priorities.map(item => ({ label: item.title, value: `${number(item.count)} مورد`, href: item.href })) }, ...result.sections.map(section => ({ title: section.title, rows: section.metrics.map(metric => ({ label: metric.label, value: `${number(metric.value)}${metric.suffix ? ` ${metric.suffix}` : ''}`, href: section.href, isSample: section.samples > 0 })) }))];
      }
      case 'products': { const rows = await this.products.findAll(); return [{ title: `کاتالوگ · ${number(rows.length)} محصول`, rows: rows.slice(0, 8).map(row => ({ label: row.name, value: `${row.price == null ? 'قیمت ثبت نشده' : `${number(row.price)} ریال`} · ${row.stockQuantity == null ? 'موجودی ثبت نشده' : `${number(row.stockQuantity)} ${row.unit}`}`, href: '/products' })) }]; }
      case 'comments': { const page = await this.comments.listAdmin({ status: 'pending' }); return [{ title: `${number(page.total)} دیدگاه در صف بررسی`, rows: page.items.slice(0, 6).map(row => ({ label: row.name, value: row.message.slice(0, 100), href: '/comments', isSample: row.isSample })) }]; }
      case 'members': { const page = await this.members.list({ kind: 'registered' }); return [{ title: `${number(page.total)} عضو سایت`, rows: page.items.slice(0, 6).map(row => ({ label: row.name, value: `${row.city || 'شهر ثبت نشده'} · ${row.isActive ? 'فعال' : 'غیرفعال'}`, href: `/site-users/${row.id}`, isSample: row.isSample })) }]; }
      case 'content': { const [articles, recipes] = await Promise.all([this.articles.adminList(true), this.recipes.adminList()]); return [{ title: 'وضعیت انتشار', rows: [{ label: 'مقالات', value: `${number(articles.length)} مقاله`, href: '/articles' }, { label: 'رسپی‌ها', value: `${number(recipes.length)} رسپی`, href: '/recipes' }, { label: 'پیش‌نویس مقاله', value: number(articles.filter(row => row.status === 'draft').length), href: '/articles?status=draft' }, { label: 'پیش‌نویس رسپی', value: number(recipes.filter(row => row.status === 'draft').length), href: '/recipes?status=draft' }] }]; }
      case 'outlets': { const rows = await this.outlets.findAll(); return [{ title: `${number(rows.length)} مرکز تعریف‌شده`, rows: rows.slice(0, 8).map(row => ({ label: row.name, value: `${row.city} · ${number(row.productSlugs.length)} محصول · ${row.isActive ? 'فعال' : 'غیرفعال'}`, href: '/sales-outlets', isSample: row.isSample })) }]; }
      case 'customers': { const rows = await this.customers.findAll(); return [{ title: `${number(rows.length)} مشتری`, rows: rows.slice(0, 6).map(row => ({ label: row.name, value: `${row.city || 'شهر ثبت نشده'} · ${row.isActive ? 'فعال' : 'غیرفعال'}`, href: '/customers' })) }]; }
      case 'collaboration': { const page = await this.collaboration.list({ status: 'new' }); return [{ title: `${number(page.total)} فرم بررسی‌نشده`, rows: page.items.slice(0, 6).map(row => ({ label: row.name ?? 'بدون نام', value: collaborationLabels[row.kind], href: '/collaboration' })) }]; }
      case 'media': { const files = await this.storage.list(); return [{ title: `${number(files.length)} فایل ثبت‌شده`, rows: files.slice(-6).reverse().map(row => ({ label: row.description || row.originalName, value: row.category, href: '/library' })) }]; }
      case 'brand': { const book = await this.brand.get(); return [{ title: 'فصل‌های برند بوک', rows: book.chapters.map(chapter => ({ label: chapter.title, value: `${number(chapter.sections.length)} بخش`, href: '/brand-book' })) }]; }
      case 'campaigns': {
        const { counts, items, total } = await this.campaigns.list({});
        return [
          { title: `وضعیت ${number(total)} کمپین`, rows: campaignStatuses.map(status => ({ label: campaignStatusLabels[status], value: number(counts[status]), href: `/campaigns?status=${status}` })) },
          { title: 'کمپین‌های اخیر', rows: items.slice(0, 6).map(item => ({
            label: item.title,
            value: [campaignStatusLabels[item.status], ...item.channels.map(channel => campaignChannelLabels[channel])].join(' · '),
            href: `/campaigns/${item._id}`,
          })) },
        ];
      }
    }
  }
  async run(user: UserDocument, text: string, scope: AssistantScope): Promise<AssistantResult> {
    const capabilities = await this.capabilities(user), planned = planAssistantSources(text, scope);
    const sources = capabilities.sources.filter(source => planned.includes(source.id));
    if (!sources.length) throw new ForbiddenException('منبع انتخاب‌شده برای این حساب در دسترس نیست.');
    const checks: AssistantResult['checks'] = [], blocks: Block[] = [];
    for (const source of sources) {
      const start = Date.now();
      try { blocks.push(...await this.read(source, user)); checks.push({ id: source.id, label: `بررسی ${source.label}`, status: 'completed', durationMs: Date.now() - start }); }
      catch { checks.push({ id: source.id, label: `بررسی ${source.label}`, status: 'unavailable', durationMs: Date.now() - start }); }
    }
    const unavailable = checks.filter(check => check.status === 'unavailable').length;
    return { accessSources: capabilities.sources.map(source => source.id), title: 'گزارش از داده‌های سامانه', summary: unavailable ? 'بخشی از منابع دریافت نشد. نتیجهٔ بخش‌های در دسترس را در ادامه می‌بینی.' : 'وضعیت منابع انتخاب‌شده را بررسی کردم. برای دیدن جزئیات یا انجام تغییرات، پیوند همان بخش را باز کن.', blocks, sources, checks, mode: 'reporting', suggestions: ['چه کارهایی نیاز به رسیدگی دارد؟', 'کدام محصولات اطلاعات ناقص دارند؟', 'دیدگاه‌های منتظر تأیید را نشان بده'] };
  }
}
