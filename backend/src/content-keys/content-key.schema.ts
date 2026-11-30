import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { CONTENT_SCOPES, ContentScope } from './content-scopes';

@Schema({ collection: 'content_api_keys', versionKey: false })
export class ContentKey {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  ownerId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true, select: false })
  secretHash: string;

  @Prop({ type: [String], enum: CONTENT_SCOPES, required: true })
  scopes: ContentScope[];

  @Prop({ required: true })
  createdAt: Date;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop()
  lastUsedAt?: Date;

  @Prop({ select: false })
  windowStartedAt?: Date;

  @Prop({ select: false })
  requestCount?: number;
}

export const ContentKeySchema = SchemaFactory.createForClass(ContentKey);
ContentKeySchema.index({ ownerId: 1, createdAt: -1 });
