import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Article } from '../articles/schemas/article.schema';
import { RecipesService } from '../recipes/recipes.service';
import { RecipeComment } from '../recipes/schemas/recipe-comment.schema';
import { KitchenMember, KitchenConversation, KitchenFavorite } from '../kitchen/kitchen.schema';
import { Product } from '../products/schemas/product.schema';
import { Customer } from '../customers/schemas/customer.schema';
import { SalesOutlet } from '../sales-outlets/schemas/sales-outlet.schema';
import { CollaborationRequest } from '../collaboration/collaboration.schema';
import { FeaturesService } from '../features/features.service';
import { StorageService } from '../storage/storage.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import { Role } from '../common/enums/role.enum';
import type { UserDocument } from '../users/schemas/user.schema';
import type { InsightKey, InsightMetric, OverviewSnapshot, RecentActivity, SectionInsight, WorkPriority } from './insights.contract';

const metric = (key: string, label: string, value: number, tone?: InsightMetric['tone']): InsightMetric => ({ key, label, value, ...(tone && value > 0 && { tone }) });
async function counts<T>(model: Model<T>, filters: Record<string, FilterQuery<T>>) {
  const values = await Promise.all(Object.entries(filters).map(async ([key, filter]) => [key, await model.countDocuments(filter)] as const));
  return Object.fromEntries(values);
}
@Injectable()
export class InsightsService {
  constructor(
    @InjectModel(Article.name) private articles: Model<Article>,
    @InjectModel(RecipeComment.name) private comments: Model<RecipeComment>,
    @InjectModel(KitchenMember.name) private members: Model<KitchenMember>,
    @InjectModel(KitchenConversation.name) private conversations: Model<KitchenConversation>,
    @InjectModel(KitchenFavorite.name) private favorites: Model<KitchenFavorite>,
    @InjectModel(Product.name) private products: Model<Product>,
    @InjectModel(Customer.name) private customers: Model<Customer>,
    @InjectModel(SalesOutlet.name) private outlets: Model<SalesOutlet>,
    @InjectModel(CollaborationRequest.name) private collaborations: Model<CollaborationRequest>,
    private recipes: RecipesService, private features: FeaturesService, private storage: StorageService,
    private campaigns: CampaignsService,
  ) {}
  async snapshot(user: UserDocument, only?: InsightKey): Promise<OverviewSnapshot> {
    const admin = [Role.ADMIN, Role.SUPER_ADMIN].includes(user.role);
    const flags = await this.features.getEnabledMap(user);
    const jobs: { key: InsightKey; load: () => Promise<SectionInsight> }[] = [];
    const priorities: WorkPriority[] = [];
    const add = (key: InsightKey, load: () => Promise<SectionInsight>) => { if (!only || only === key) jobs.push({ key, load }); };
    const section = (key: InsightKey, title: string, metrics: InsightMetric[], samples = 0, hint?: string): SectionInsight => ({ key, title, href: `/${key}`, metrics, samples, ...(hint && { hint }) });
    const priority = (key: string, title: string, description: string, count: number, href: string, tone: WorkPriority['tone'] = 'attention') => { if (count > 0) priorities.push({ key, title, description, count, href, tone }); };
    if (admin) {
      add('campaigns', async () => {
        const { counts } = await this.campaigns.list({});
        return section('campaigns', 'کمپین‌ها', [
          metric('active', 'در حال اجرا', counts.active, 'positive'), metric('planned', 'برنامه‌ریزی‌شده', counts.planned),
          metric('draft', 'پیش‌نویس', counts.draft), metric('completed', 'پایان‌یافته', counts.completed),
        ]);
      });
      add('articles', async () => {
        const c = await counts(this.articles, { total: {}, live: { status: 'published', publishedAt: { $lte: new Date() } }, draft: { status: 'draft' }, staged: { status: 'published', draftVersion: { $ne: null } } });
        priority('article-drafts', 'پیش‌نویس‌های مقاله', 'نسخه‌های تازه را مرور کنید.', c.draft, '/articles?status=draft', 'neutral');
        priority('article-staged', 'تغییرات منتشرنشدهٔ مقالات', 'ویرایش‌های باقی‌مانده را بررسی کنید.', c.staged, '/articles?status=staged', 'neutral');
        return section('articles', 'مجلهٔ ات‌مت', [metric('total', 'مقاله', c.total), metric('live', 'منتشرشده', c.live, 'positive'), metric('draft', 'پیش‌نویس', c.draft), metric('staged', 'تغییر منتشرنشده', c.staged, 'attention')]);
      });
      add('recipes', async () => {
        const rows = await this.recipes.adminList();
        const draft = rows.filter(row => row.status === 'draft').length, staged = rows.filter(row => row.hasUnpublishedChanges).length;
        priority('recipe-drafts', 'پیش‌نویس‌های رسپی', 'نسخه‌های تازه را مرور کنید.', draft, '/recipes?status=draft', 'neutral');
        priority('recipe-staged', 'تغییرات منتشرنشدهٔ رسپی‌ها', 'ویرایش‌های باقی‌مانده را بررسی کنید.', staged, '/recipes?status=pending', 'neutral');
        return section('recipes', 'آشپزخانهٔ ات‌مت', [metric('total', 'رسپی', rows.length), metric('live', 'منتشرشده', rows.filter(row => row.status === 'published').length, 'positive'), metric('draft', 'پیش‌نویس', draft), metric('staged', 'تغییر منتشرنشده', staged, 'attention')]);
      });
      add('comments', async () => {
        const c = await counts(this.comments, { total: {}, pending: { $or: [{ status: 'pending' }, { status: { $exists: false } }] }, approved: { status: 'approved' }, rejected: { status: 'rejected' }, sample: { isSample: true } });
        priority('comments', 'دیدگاه‌های منتظر تأیید', 'نظرها را بخوانید و دربارهٔ انتشارشان تصمیم بگیرید.', c.pending, '/comments');
        return section('comments', 'دیدگاه‌ها', [metric('total', 'دیدگاه', c.total), metric('pending', 'منتظر تأیید', c.pending, 'attention'), metric('approved', 'تأییدشده', c.approved, 'positive'), metric('rejected', 'ردشده', c.rejected)], c.sample);
      });
      add('site-users', async () => {
        const week = new Date(Date.now() - 7 * 86400000);
        const [c, chats, favorites] = await Promise.all([counts(this.members, { total: { guest: false }, active: { guest: false, isActive: { $ne: false } }, blocked: { guest: false, isActive: false }, recent: { guest: false, createdAt: { $gte: week } }, sample: { isSample: true }, guests: { guest: true } }), this.conversations.countDocuments(), this.favorites.countDocuments()]);
        return section('site-users', 'کاربران سایت', [metric('total', 'عضو', c.total), metric('active', 'حساب فعال', c.active, 'positive'), metric('recent', 'عضو در ۷ روز اخیر', c.recent), metric('blocked', 'حساب غیرفعال', c.blocked)], c.sample, `${c.guests.toLocaleString('fa-IR')} مهمان · ${chats.toLocaleString('fa-IR')} گفتگو · ${favorites.toLocaleString('fa-IR')} علاقه‌مندی`);
      });
      add('collaboration', async () => {
        const c = await counts(this.collaborations, { total: {}, pending: { reviewed: { $ne: true } }, sales: { kind: 'sales' }, employment: { kind: 'employment' }, satisfaction: { kind: 'satisfaction' }, feedback: { kind: 'feedback' } });
        priority('collaboration', 'فرم‌های تازهٔ سایت', 'درخواست‌ها و بازخوردهای تازه را بررسی کنید.', c.pending, '/collaboration?status=new');
        return section('collaboration', 'درخواست‌ها و بازخوردها', [
          metric('total', 'پاسخ ثبت‌شده', c.total), metric('pending', 'بررسی‌نشده', c.pending, 'attention'),
          metric('sales', 'نمایندگی فروش', c.sales), metric('employment', 'استخدام', c.employment),
          metric('satisfaction', 'سنجش رضایت', c.satisfaction), metric('feedback', 'انتقادات و پیشنهادات', c.feedback),
        ]);
      });
      add('library', async () => {
        const images = await this.storage.list();
        return section('library', 'کتابخانهٔ رسانه', [metric('total', 'فایل ثبت‌شده', images.length), metric('products', 'تصویر محصول', images.filter(row => row.category === 'products').length), metric('branding', 'دارایی برند', images.filter(row => row.category === 'branding').length), { key: 'size', label: 'حجم کل', value: Math.round(images.reduce((sum, row) => sum + row.size, 0) / 1048576), suffix: 'مگابایت' }], 0, 'بر پایهٔ فهرست رسانه‌ها؛ بررسی دسترس‌پذیری فایل در کتابخانه انجام می‌شود.');
      });
    }
    if ([Role.ADMIN, Role.SUPER_ADMIN, Role.SALES_MANAGER, Role.MARKETER, Role.DISTRIBUTION_AGENT].includes(user.role)) {
      add('sales-outlets', async () => {
        const c = await counts(this.outlets, { total: {}, active: { isActive: true }, stores: { kind: 'store' }, distributors: { kind: 'distributor' }, sample: { isSample: true } });
        return section('sales-outlets', 'مراکز فروش و پخش', [metric('total', 'مرکز تعریف‌شده', c.total), metric('active', 'مرکز فعال', c.active, 'positive'), metric('stores', 'فروشگاه', c.stores), metric('distributors', 'مرکز پخش', c.distributors)], c.sample);
      });
      if (flags['erp.products'] !== false) add('products', async () => {
        const c = await counts(this.products, { total: {}, active: { isActive: true }, missingPrice: { price: null }, missingStock: { stockQuantity: null }, incomplete: { $or: [{ price: null }, { stockQuantity: null }] } });
        if (admin) priority('product-data', 'تکمیل اطلاعات محصولات', 'قیمت و موجودیِ ثبت‌نشده را تکمیل کنید.', c.incomplete, '/products?status=incomplete', 'neutral');
        return section('products', 'کاتالوگ محصولات', [metric('total', 'محصول', c.total), metric('active', 'محصول فعال', c.active, 'positive'), metric('missingPrice', 'بدون قیمت', c.missingPrice, 'attention'), metric('missingStock', 'بدون موجودی ثبت‌شده', c.missingStock, 'attention')]);
      });
    }
    if ([Role.ADMIN, Role.SUPER_ADMIN, Role.SALES_MANAGER, Role.MARKETER].includes(user.role) && flags['crm.customers'] !== false) add('customers', async () => {
      const [c, cities] = await Promise.all([counts(this.customers, { total: {}, active: { isActive: true }, inactive: { isActive: false } }), this.customers.distinct('city')]);
      return section('customers', 'مشتریان', [metric('total', 'مشتری', c.total), metric('active', 'مشتری فعال', c.active, 'positive'), metric('inactive', 'غیرفعال', c.inactive), metric('cities', 'شهر', cities.filter(city => city?.trim()).length)]);
    });
    const loaded = await Promise.allSettled(jobs.map(job => job.load()));
    const sections = loaded.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
    const unavailable = loaded.flatMap((result, index) => result.status === 'rejected' ? [jobs[index].key] : []);
    let recent: RecentActivity[] = [];
    if (admin && !only) {
      const [members, comments] = await Promise.all([this.members.find({ guest: false }).select('name createdAt isSample').sort({ createdAt: -1 }).limit(3).lean(), this.comments.find().select('name targetTitle createdAt isSample').sort({ _id: -1 }).limit(3).lean()]);
      recent = [...members.map(row => ({ id: `member-${row._id}`, title: row.name, description: 'عضو جدید سایت', at: row.createdAt.toISOString(), href: `/site-users/${row._id}`, isSample: row.isSample === true })), ...comments.map(row => ({ id: `comment-${row._id}`, title: row.targetTitle || 'دیدگاه تازه', description: `دیدگاه ${row.name}`, at: row.createdAt.toISOString(), href: '/comments?status=all', isSample: row.isSample === true }))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
    }
    return { generatedAt: new Date().toISOString(), sections, priorities: priorities.sort((a, b) => Number(a.tone !== 'attention') - Number(b.tone !== 'attention') || b.count - a.count), recent, unavailable };
  }
}
