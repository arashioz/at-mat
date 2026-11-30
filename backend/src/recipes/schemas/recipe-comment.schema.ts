import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';
import { recipeCommentLimits as limits } from '../recipe-comments.contract';

@Schema({ timestamps: { createdAt: true, updatedAt: false }, versionKey: false })
export class RecipeComment {
  @Prop() recipeId?: number;
  @Prop({ enum: ['recipe', 'article', 'flavor'], default: 'recipe' }) targetKind: string;
  @Prop() targetSlug?: string;
  @Prop() targetTitle?: string;
  @Prop({ enum: ['pending', 'approved', 'rejected'], default: 'pending' }) status: string;
  @Prop({ type: MongoSchema.Types.ObjectId, index: true }) memberId?: Types.ObjectId;
  @Prop({ default: '' }) email: string;
  @Prop({ default: '' }) moderationNote: string;
  @Prop() reviewedBy?: string;
  @Prop({ type: Date }) reviewedAt?: Date;
  @Prop({ default: 0 }) revision: number;
  @Prop({ default: false }) isSample: boolean;
  @Prop({ required: true }) requestId: string;
  @Prop({ required: true, trim: true, minlength: limits.nameMin, maxlength: limits.nameMax }) name: string;
  @Prop({ required: true, trim: true, minlength: limits.messageMin, maxlength: limits.messageMax }) message: string;
  createdAt: Date;
}

export const RecipeCommentSchema = SchemaFactory.createForClass(RecipeComment);
RecipeCommentSchema.index({ recipeId: 1, requestId: 1 }, { unique: true });
RecipeCommentSchema.index({ recipeId: 1, _id: -1 });
RecipeCommentSchema.index({ targetKind: 1, targetSlug: 1, requestId: 1 }, { unique: true, partialFilterExpression: { targetSlug: { $type: 'string' } } });
RecipeCommentSchema.index({ status: 1, _id: -1 });
