import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isMongoId } from 'class-validator';
import { type FilterQuery, Model } from 'mongoose';
import type { CampaignBrief, CampaignStatus } from '../common/campaigns';
import { CampaignListDto, CreateCampaignDto, UpdateCampaignDto } from './campaign.dto';
import { Campaign } from './campaign.schema';

const pageSize = 24;
const safeDetails = '-createdBy -updatedBy -requestId';
const listFields = 'title objective status channels startsOn endsOn budget';
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function campaignBrief(dto: CreateCampaignDto | UpdateCampaignDto): CampaignBrief {
  const { title, status, objective = '', audience = '', message = '', notes = '', channels,
    startsOn, endsOn, budget, indicator = '', target, actual } = dto;

  if (startsOn && endsOn && startsOn > endsOn) {
    throw new BadRequestException('تاریخ پایان کمپین باید هم‌زمان یا بعد از تاریخ شروع باشد.');
  }
  if ((status === 'planned' || status === 'active') && (!objective || !channels?.length || !startsOn || !endsOn)) {
    throw new BadRequestException('برای برنامه‌ریزی یا شروع کمپین، هدف، کانال و تاریخ شروع و پایان را وارد کنید.');
  }
  if (!indicator && (target != null || actual != null)) {
    throw new BadRequestException('برای ثبت مقدار هدف یا نتیجه، نام شاخص را وارد کنید.');
  }

  return {
    title, status, objective: objective ?? '', audience: audience ?? '', message: message ?? '', notes: notes ?? '',
    channels: channels ?? [], startsOn: startsOn ?? null, endsOn: endsOn ?? null, budget: budget ?? null,
    indicator: indicator ?? '', target: target ?? null, actual: actual ?? null,
  };
}

@Injectable()
export class CampaignsService {
  constructor(@InjectModel(Campaign.name) private readonly campaigns: Model<Campaign>) {}

  async list({ q, status, channel, page = 1 }: CampaignListDto) {
    const search = q && new RegExp(escapeRegex(q), 'i');
    const scope: FilterQuery<Campaign> = {
      ...(channel && { channels: channel }),
      ...(search && { $or: [{ title: search }, { objective: search }] }),
    };
    const filter = { ...scope, ...(status && { status }) };
    const [items, grouped] = await Promise.all([
      this.campaigns.find(filter).select(listFields).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean().exec(),
      this.campaigns.aggregate<{ _id: CampaignStatus; count: number }>([
        { $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } },
      ]).exec(),
    ]);
    const counts = { draft: 0, planned: 0, active: 0, completed: 0, archived: 0 };
    for (const row of grouped) counts[row._id] = row.count;
    const total = status ? counts[status] : Object.values(counts).reduce((sum, count) => sum + count, 0);
    return { items, total, page, pageSize, counts };
  }

  async findOne(id: string) {
    this.validateId(id);
    const campaign = await this.campaigns.findById(id).select(safeDetails).lean().exec();
    if (!campaign) throw new NotFoundException('کمپین پیدا نشد.');
    return campaign;
  }

  async create(dto: CreateCampaignDto, userId: string) {
    const brief = campaignBrief(dto);
    const fields = { ...brief, createdBy: userId, updatedBy: userId, revision: 0 };
    if (!dto.requestId) {
      const campaign = await this.campaigns.create(fields);
      return this.findOne(campaign.id);
    }

    const key = { createdBy: userId, requestId: dto.requestId };
    const now = new Date();
    try {
      return await this.campaigns.findOneAndUpdate(key, {
        $setOnInsert: { ...fields, ...key, createdAt: now, updatedAt: now },
      }, { upsert: true, new: true, runValidators: true, timestamps: false }).select(safeDetails).lean().exec();
    } catch (problem) {
      if ((problem as { code?: number }).code !== 11000) throw problem;
      const existing = await this.campaigns.findOne(key).select(safeDetails).lean().exec();
      if (!existing) throw problem;
      return existing;
    }
  }

  async update(id: string, dto: UpdateCampaignDto, userId: string) {
    this.validateId(id);
    const campaign = await this.campaigns.findOneAndUpdate(
      { _id: id, revision: dto.revision },
      { $set: { ...campaignBrief(dto), updatedBy: userId }, $inc: { revision: 1 } },
      { new: true, runValidators: true },
    ).select(safeDetails).lean().exec();
    if (campaign) return campaign;
    if (!(await this.campaigns.exists({ _id: id }))) throw new NotFoundException('کمپین پیدا نشد.');
    throw new ConflictException('این کمپین در نشست دیگری تغییر کرده است. نسخهٔ تازه را باز کنید.');
  }

  private validateId(id: string) {
    if (!isMongoId(id)) throw new NotFoundException('کمپین پیدا نشد.');
  }
}
