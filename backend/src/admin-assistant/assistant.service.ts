import { BadRequestException, ConflictException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { UserDocument } from '../users/schemas/user.schema';
import { KitchenAuthService } from '../kitchen/kitchen-auth.service';
import { AssistantToolsService } from './assistant-tools.service';
import { AdminAssistantConversation } from './assistant.schema';
import { AssistantCreateDto, AssistantSendDto } from './assistant.dto';
import type { AssistantMessage } from './assistant.contract';
import { projectAssistantMessages } from './assistant.policy';
const view = (row: AdminAssistantConversation) => ({ id: row._id.toString(), title: row.title, messages: row.messages, updatedAt: row.updatedAt, pending: !!row.busyUntil && row.busyUntil > new Date() });
@Injectable()
export class AdminAssistantService implements OnModuleInit {
  constructor(@InjectModel(AdminAssistantConversation.name) private conversations: Model<AdminAssistantConversation>, private tools: AssistantToolsService, private limits: KitchenAuthService) {}
  async onModuleInit() { await this.conversations.init(); }
  capabilities(user: UserDocument) { return this.tools.capabilities(user); }
  private async present(user: UserDocument, row: AdminAssistantConversation) {
    const allowed = (await this.capabilities(user)).sources.map(source => source.id);
    return { ...view(row), messages: projectAssistantMessages(row.messages, allowed) };
  }
  async list(user: UserDocument, page = 1) {
    const filter = { ownerId: user._id };
    const [rows, total] = await Promise.all([this.conversations.find(filter).select('_id title updatedAt').sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20).lean(), this.conversations.countDocuments(filter)]);
    return { items: rows.map(row => ({ id: row._id.toString(), title: row.title, updatedAt: row.updatedAt })), total, pageSize: 20 };
  }
  async create(user: UserDocument, dto: AssistantCreateDto) {
    await this.limits.rate(`admin-assistant-create:${user._id}`, 60);
    return this.present(user, (await this.conversations.create({ ownerId: user._id, title: dto.title || 'گفتگوی تازه' })).toObject());
  }
  async get(user: UserDocument, id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('گفتگو پیدا نشد.');
    const row = await this.conversations.findOne({ _id: id, ownerId: user._id }).lean();
    if (!row) throw new NotFoundException('گفتگو در حساب شما پیدا نشد.');
    return this.present(user, row);
  }
  async send(user: UserDocument, id: string, dto: AssistantSendDto) {
    const current = await this.get(user, id);
    const duplicate = current.messages.find(message => message.requestId === dto.requestId && message.role === 'user');
    if (duplicate) { if (duplicate.text !== dto.text || duplicate.scope !== dto.scope) throw new ConflictException('شناسهٔ درخواست تکراری است.'); return current; }
    if (current.messages.length >= 80) throw new BadRequestException('این گفتگو طولانی شده؛ گفتگوی تازه‌ای شروع کنید.');
    await this.limits.rate(`admin-assistant-message:${user._id}`, 100);
    const lease = randomUUID();
    const locked = await this.conversations.findOneAndUpdate({ _id: id, ownerId: user._id, 'messages.requestId': { $ne: dto.requestId }, $or: [{ busyUntil: null }, { busyUntil: { $lt: new Date() } }] }, { $set: { lease, busyUntil: new Date(Date.now() + 90000) } }, { new: true }).lean();
    if (!locked) throw new ConflictException('بررسی قبلی هنوز تمام نشده است؛ کمی بعد دوباره تلاش کنید.');
    try {
      if (locked.messages.length >= 80) throw new BadRequestException('این گفتگو طولانی شده؛ گفتگوی تازه‌ای شروع کنید.');
      const result = await this.tools.run(user, dto.text, dto.scope), createdAt = new Date().toISOString();
      const messages: AssistantMessage[] = [ { id: randomUUID(), requestId: dto.requestId, role: 'user', text: dto.text, scope: dto.scope, createdAt }, { id: randomUUID(), requestId: dto.requestId, role: 'assistant', text: result.summary, result, createdAt } ];
      const row = await this.conversations.findOneAndUpdate({ _id: id, ownerId: user._id, lease }, { $push: { messages: { $each: messages } }, $set: { lease: null, busyUntil: null, ...(locked.messages.length === 0 && { title: dto.text.slice(0, 75) }) } }, { new: true }).lean();
      if (!row) throw new ConflictException('گفتگو تغییر کرده؛ صفحه را تازه کنید.');
      return this.present(user, row);
    } finally { await this.conversations.updateOne({ _id: id, ownerId: user._id, lease }, { $set: { lease: null, busyUntil: null } }); }
  }
}
