import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { collaborationKinds, feedbackTypes, satisfactionRatings, type CollaborationKind, type FeedbackType } from '../common/collaboration';
import { SALES_PRODUCT_SLUGS } from '../sales-outlets/sales-outlets.catalog';

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class CollaborationRequest {
  @Prop({ type: String, required: true }) _id: string;
  @Prop({ type: String, enum: collaborationKinds, required: true }) kind: CollaborationKind;
  @Prop() name?: string;
  @Prop() phone?: string;
  @Prop() city?: string;
  @Prop() email?: string;
  @Prop() company?: string;
  @Prop() jobArea?: string;
  @Prop() resumeUrl?: string;
  @Prop({ type: Number, enum: satisfactionRatings }) rating?: number;
  @Prop({ type: String, enum: feedbackTypes }) feedbackType?: FeedbackType;
  @Prop({ type: String, enum: SALES_PRODUCT_SLUGS }) productSlug?: string;
  @Prop() details?: string;
  @Prop({ default: false }) reviewed: boolean;
  createdAt: Date;
}

export const CollaborationRequestSchema = SchemaFactory.createForClass(CollaborationRequest);
CollaborationRequestSchema.index({ createdAt: -1, _id: -1 });
