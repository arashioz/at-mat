import { ConflictException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RecipeComment } from '../recipes/schemas/recipe-comment.schema';
import { RecipesService } from '../recipes/recipes.service';
import { ArticlesService } from '../articles/articles.service';
import { KitchenMember } from '../kitchen/kitchen.schema';
import { SALES_PRODUCTS } from '../sales-outlets/sales-outlets.catalog';
import { AdminCommentsQueryDto, CommentTargetDto, CreateCommentDto, ModerateCommentDto } from './comments.dto';
const publicView = (row: RecipeComment & { _id: Types.ObjectId }) => ({ id: row._id.toString(), name: row.name, message: row.message, createdAt: row.createdAt });
@Injectable()
export class CommentsService implements OnModuleInit {
  constructor(@InjectModel(RecipeComment.name) private comments: Model<RecipeComment>, private recipes: RecipesService, private articles: ArticlesService) {}
  async onModuleInit() { await this.comments.init(); }
  private async target(kind: string, slug: string) {
    if (kind === 'recipe') { const row = await this.recipes.publicOne(slug); return { title: row.title, recipeId: row.id }; }
    if (kind === 'article') { const row = await this.articles.publicOne(slug); return { title: row.title }; }
    const flavor = SALES_PRODUCTS.find(item => item.slug === slug);
    if (!flavor) throw new NotFoundException('صفحه پیدا نشد.');
    return { title: flavor.label };
  }
  async listPublic({ kind, slug, before }: CommentTargetDto) {
    const target = await this.target(kind, slug);
    const filter = { status: 'approved', isSample: { $ne: true }, ...(kind === 'recipe' ? { $or: [{ targetKind: kind, targetSlug: slug }, { recipeId: target.recipeId }] } : { targetKind: kind, targetSlug: slug }), ...(before && { _id: { $lt: new Types.ObjectId(before) } }) };
    const rows = await this.comments.find(filter).sort({ _id: -1 }).limit(9).lean();
    const items = rows.slice(0, 8).map(publicView);
    return { items, nextCursor: rows.length > 8 ? items.at(-1)!.id : null };
  }
  async submit({ kind, slug }: CommentTargetDto, dto: CreateCommentDto, member: KitchenMember | null) {
    const target = await this.target(kind, slug);
    const filter = { targetKind: kind, targetSlug: slug, requestId: dto.requestId };
    const data = { ...filter, targetTitle: target.title, ...('recipeId' in target && { recipeId: target.recipeId }), name: member && !member.guest ? member.name : dto.name, message: dto.message, email: member && !member.guest ? member.email : dto.email ?? '', ...(member && !member.guest && { memberId: member._id }), status: 'pending', revision: 0 };
    try { await this.comments.updateOne(filter, { $setOnInsert: data }, { upsert: true, runValidators: true }); }
    catch (error) { if ((error as { code?: number }).code !== 11000) throw error; }
    return { accepted: true };
  }
  async listAdmin({ page = 1, status = 'pending', kind, q = '', memberId }: AdminCommentsQueryDto) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const conditions: object[] = [];
    if (status === 'pending') conditions.push({ $or: [{ status }, { status: { $exists: false } }] });
    else if (status !== 'all') conditions.push({ status });
    if (kind) conditions.push(kind === 'recipe' ? { $or: [{ targetKind: kind }, { targetKind: { $exists: false } }] } : { targetKind: kind });
    if (memberId) conditions.push({ memberId: new Types.ObjectId(memberId) });
    if (escaped) conditions.push({ $or: ['name', 'message', 'email', 'targetTitle'].map(field => ({ [field]: { $regex: escaped, $options: 'i' } })) });
    const filter = conditions.length ? { $and: conditions } : {};
    const [rows, total, pending] = await Promise.all([this.comments.find(filter).sort({ _id: -1 }).skip((page - 1) * 20).limit(20).lean(), this.comments.countDocuments(filter), this.comments.countDocuments({ $or: [{ status: 'pending' }, { status: { $exists: false } }] })]);
    const legacy = rows.some(row => !row.targetSlug) ? await this.recipes.adminList() : [];
    return { items: rows.map(row => { const recipe = legacy.find(item => item.id === row.recipeId); return { id: row._id.toString(), name: row.name, email: row.email ?? '', message: row.message, memberId: row.memberId?.toString(), kind: row.targetKind ?? 'recipe', slug: row.targetSlug ?? recipe?.slug ?? '', title: row.targetTitle ?? recipe?.title ?? 'رسپی', status: row.status ?? 'pending', isSample: row.isSample === true, note: row.moderationNote ?? '', revision: row.revision ?? 0, createdAt: row.createdAt, reviewedAt: row.reviewedAt }; }), total, pending, pageSize: 20 };
  }
  async moderate(id: string, dto: ModerateCommentDto, actorId: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('دیدگاه پیدا نشد.');
    const version = dto.revision === 0 ? { $or: [{ revision: 0 }, { revision: { $exists: false } }] } : { revision: dto.revision };
    const row = await this.comments.findOneAndUpdate({ _id: id, ...version }, { $set: { status: dto.status, moderationNote: dto.note, reviewedBy: actorId, reviewedAt: new Date() }, $inc: { revision: 1 } }, { new: true, runValidators: true }).lean();
    if (!row) { if (!await this.comments.exists({ _id: id })) throw new NotFoundException('دیدگاه پیدا نشد.'); throw new ConflictException('این دیدگاه تغییر کرده است؛ فهرست را تازه کنید.'); }
    return { id, status: row.status, revision: row.revision };
  }
}
