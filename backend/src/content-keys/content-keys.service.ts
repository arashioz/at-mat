import {
  ForbiddenException, HttpException, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Model, Types } from 'mongoose';
import { Role } from '../common/enums/role.enum';
import { UsersService } from '../users/users.service';
import { ContentKey } from './content-key.schema';
import { CreateContentKeyDto } from './create-content-key.dto';
import { ContentScope } from './content-scopes';

const TOKEN_PATTERN = /^Bearer atmat_([a-f0-9]{24})_([A-Za-z0-9_-]{43})$/i;
const ONE_DAY = 86_400_000;
const REQUESTS_PER_MINUTE = 120;
const digest = (secret: string) => createHash('sha256').update(secret).digest();
const invalidKey = () => new UnauthorizedException('API key is missing, invalid, expired or revoked.');

function details(key: ContentKey) {
  const id = key._id.toString();
  return {
    id, name: key.name, prefix: `atmat_…${id.slice(-8)}`, scopes: key.scopes,
    createdAt: key.createdAt, expiresAt: key.expiresAt, lastUsedAt: key.lastUsedAt ?? null,
  };
}

@Injectable()
export class ContentKeysService {
  constructor(
    @InjectModel(ContentKey.name) private readonly keys: Model<ContentKey>,
    private readonly users: UsersService,
  ) {}

  async create(ownerId: Types.ObjectId, dto: CreateContentKeyDto) {
    const secret = randomBytes(32).toString('base64url');
    const now = new Date();
    const row = await this.keys.create({
      ownerId, name: dto.name, scopes: dto.scopes,
      secretHash: digest(secret).toString('hex'), createdAt: now,
      expiresAt: new Date(now.getTime() + dto.expiresInDays * ONE_DAY),
    });
    return { ...details(row), token: `atmat_${row._id.toString()}_${secret}` };
  }

  async list(ownerId: Types.ObjectId) {
    const rows = await this.keys.find({ ownerId }).sort({ createdAt: -1 }).lean().exec();
    return rows.map(details);
  }

  async revoke(ownerId: Types.ObjectId, id: string) {
    if (!/^[a-f0-9]{24}$/i.test(id)) throw new NotFoundException('کلید پیدا نشد.');
    const result = await this.keys.deleteOne({ _id: id, ownerId }).exec();
    if (!result.deletedCount) throw new NotFoundException('کلید پیدا نشد.');
  }

  async authenticate(authorization: string | undefined, scope: ContentScope): Promise<string> {
    const match = authorization?.match(TOKEN_PATTERN);
    if (!match) throw invalidKey();
    const [, id, secret] = match;
    const key = await this.keys.findById(id).select('+secretHash').lean().exec();
    if (!key || key.expiresAt.getTime() <= Date.now()
      || !timingSafeEqual(digest(secret), Buffer.from(key.secretHash, 'hex'))) {
      throw invalidKey();
    }

    const owner = await this.users.findById(key.ownerId.toString()).catch(error => {
      if (error instanceof NotFoundException) throw invalidKey();
      throw error;
    });
    if (!owner.isActive || ![Role.ADMIN, Role.SUPER_ADMIN].includes(owner.role)) throw invalidKey();
    if (!key.scopes.includes(scope)) throw new ForbiddenException(`API key requires scope: ${scope}.`);

    const now = new Date();
    const freshWindow = { $lte: [{ $ifNull: ['$windowStartedAt', new Date(0)] }, new Date(now.getTime() - 60_000)] };
    const used = await this.keys.findOneAndUpdate(
      {
        _id: key._id, expiresAt: { $gt: now },
        $or: [
          { windowStartedAt: { $lte: new Date(now.getTime() - 60_000) } },
          { requestCount: { $lt: REQUESTS_PER_MINUTE } },
          { requestCount: { $exists: false } },
        ],
      },
      [{
        $set: {
          windowStartedAt: { $cond: [freshWindow, now, '$windowStartedAt'] },
          requestCount: { $cond: [freshWindow, 1, { $add: ['$requestCount', 1] }] },
          lastUsedAt: now,
        },
      }],
      { projection: { _id: 1 } },
    ).lean().exec();
    if (!used) {
      if (!await this.keys.exists({ _id: key._id, expiresAt: { $gt: new Date() } })) throw invalidKey();
      throw new HttpException('API key rate limit exceeded. Retry within a minute.', 429);
    }
    return key.ownerId.toString();
  }
}
