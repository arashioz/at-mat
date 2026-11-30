import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';
import type { AssistantMessage } from './assistant.contract';
@Schema({ collection: 'admin_assistant_conversations', timestamps: true, versionKey: false })
export class AdminAssistantConversation {
  _id: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, required: true }) ownerId: Types.ObjectId;
  @Prop({ default: 'گفتگوی تازه', maxlength: 90 }) title: string;
  @Prop({ type: [MongoSchema.Types.Mixed], default: [] }) messages: AssistantMessage[];
  @Prop({ type: Date, default: null }) busyUntil: Date | null;
  @Prop({ type: String, default: null }) lease: string | null;
  updatedAt: Date;
}
export const AdminAssistantConversationSchema = SchemaFactory.createForClass(AdminAssistantConversation);
AdminAssistantConversationSchema.index({ ownerId: 1, updatedAt: -1 });
