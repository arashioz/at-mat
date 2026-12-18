import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { campaignChannels, campaignStatuses, type CampaignBrief, type CampaignChannel, type CampaignStatus } from '../common/campaigns';

@Schema({ timestamps: true, versionKey: false })
export class Campaign implements CampaignBrief {
  @Prop({ required: true }) title: string;
  @Prop({ default: '' }) objective: string;
  @Prop({ default: '' }) audience: string;
  @Prop({ default: '' }) message: string;
  @Prop({ default: '' }) notes: string;
  @Prop({ type: String, enum: campaignStatuses, required: true }) status: CampaignStatus;
  @Prop({ type: [String], enum: campaignChannels, default: [] }) channels: CampaignChannel[];
  @Prop({ type: String, default: null }) startsOn: string | null;
  @Prop({ type: String, default: null }) endsOn: string | null;
  @Prop({ type: Number, default: null }) budget: number | null;
  @Prop({ default: '' }) indicator: string;
  @Prop({ type: Number, default: null }) target: number | null;
  @Prop({ type: Number, default: null }) actual: number | null;
  @Prop({ default: 0 }) revision: number;
  @Prop({ required: true }) createdBy: string;
  @Prop({ required: true }) updatedBy: string;
  @Prop() requestId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const CampaignSchema = SchemaFactory.createForClass(Campaign);
CampaignSchema.index({ updatedAt: -1, _id: -1 });
CampaignSchema.index({ status: 1, updatedAt: -1, _id: -1 });
CampaignSchema.index({ createdBy: 1, requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } });
