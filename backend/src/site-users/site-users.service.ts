import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { KitchenConversation, KitchenFavorite, KitchenMember, KitchenSavedRecipe, KitchenSession } from '../kitchen/kitchen.schema';
import { KitchenService } from '../kitchen/kitchen.service';
import { SiteUsersQueryDto, UpdateSiteUserDto } from './site-users.dto';

const profile = (row: KitchenMember) => ({ id: row._id.toString(), name: row.name, email: row.email ?? '', phone: row.phone ?? '', city: row.city ?? '', bio: row.bio ?? '', guest: row.guest, isActive: row.isActive !== false, isSample: row.isSample === true, adminNote: row.adminNote ?? '', createdAt: row.createdAt, updatedAt: row.updatedAt, lastLoginAt: row.lastLoginAt });
@Injectable()
export class SiteUsersService {
  constructor(
    @InjectModel(KitchenMember.name) private members: Model<KitchenMember>,
    @InjectModel(KitchenSession.name) private sessions: Model<KitchenSession>,
    @InjectModel(KitchenConversation.name) private conversations: Model<KitchenConversation>,
    @InjectModel(KitchenSavedRecipe.name) private saved: Model<KitchenSavedRecipe>,
    @InjectModel(KitchenFavorite.name) private favorites: Model<KitchenFavorite>,
    private kitchen: KitchenService,
  ) {}
  private async member(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('کاربر پیدا نشد.');
    const row = await this.members.findById(id).select('+adminNote').lean();
    if (!row) throw new NotFoundException('کاربر پیدا نشد.');
    return row;
  }
  async list({ page = 1, q = '', kind = 'registered', status = 'all' }: SiteUsersQueryDto) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = { ...(kind !== 'all' && { guest: kind === 'guest' }), ...(status !== 'all' && { isActive: status === 'blocked' ? false : { $ne: false } }), ...(escaped && { $or: ['name', 'email', 'phone', 'city'].map(field => ({ [field]: { $regex: escaped, $options: 'i' } })) }) };
    const [rows, total] = await Promise.all([this.members.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20).lean(), this.members.countDocuments(filter)]);
    return { items: rows.map(profile), total, pageSize: 20 };
  }
  async detail(id: string) {
    const member = await this.member(id), filter = { memberId: member._id };
    const [conversations, saved, favorites] = await Promise.all([this.conversations.countDocuments(filter), this.saved.countDocuments(filter), this.favorites.countDocuments(filter)]);
    return { member: profile(member), totals: { conversations, saved, favorites } };
  }
  async update(id: string, dto: UpdateSiteUserDto) {
    const member = await this.member(id);
    if (member.guest && dto.email) throw new BadRequestException('حساب مهمان از مسیر ثبت‌نام به عضو تبدیل می‌شود.');
    try { await this.members.updateOne({ _id: member._id }, { $set: dto }, { runValidators: true }); }
    catch (error) { if ((error as { code?: number }).code === 11000) throw new ConflictException('این ایمیل برای حساب دیگری ثبت شده است.'); throw error; }
    if (!dto.isActive) await this.sessions.deleteMany({ memberId: member._id });
    return this.detail(id);
  }
  async history(id: string, page = 1) {
    const member = await this.member(id), filter = { memberId: member._id };
    const [rows, total] = await Promise.all([this.conversations.find(filter).select('_id title updatedAt createdAt').sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20).lean(), this.conversations.countDocuments(filter)]);
    return { items: rows.map(row => ({ id: row._id, title: row.title, updatedAt: row.updatedAt })), total, pageSize: 20 };
  }
  async conversation(id: string, conversationId: string) { return this.kitchen.get(await this.member(id), conversationId); }
  async savedRecipes(id: string, page = 1) {
    const member = await this.member(id), filter = { memberId: member._id };
    const [rows, total] = await Promise.all([this.saved.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20).lean(), this.saved.countDocuments(filter)]);
    return { items: rows.map(row => ({ id: row._id.toString(), recipe: row.recipe, createdAt: row.createdAt })), total, pageSize: 20 };
  }
  async favoriteRecipes(id: string, page = 1) {
    const member = await this.member(id);
    if (member.guest) return { items: [], total: 0, pageSize: 20 };
    return this.kitchen.listFavorites(member, page);
  }
}
