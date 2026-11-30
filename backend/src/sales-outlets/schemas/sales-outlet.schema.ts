import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { SALES_PRODUCT_SLUGS } from '../sales-outlets.catalog';

@Schema({ timestamps: true, versionKey: false })
export class SalesOutlet {
  @Prop({ required: true, trim: true, maxlength: 160 }) name: string;
  @Prop({ required: true, type: String, enum: ['store', 'distributor'] }) kind: 'store' | 'distributor';
  @Prop({ required: true, trim: true, maxlength: 100 }) city: string;
  @Prop({ required: true, trim: true, maxlength: 700 }) address: string;
  @Prop({ default: '', trim: true }) phone: string;
  @Prop({ default: '', trim: true, maxlength: 4000 }) description: string;
  @Prop({ required: true, min: -90, max: 90 }) latitude: number;
  @Prop({ required: true, min: -180, max: 180 }) longitude: number;
  @Prop({ type: [String], enum: SALES_PRODUCT_SLUGS, default: [] }) productSlugs: string[];
  @Prop({ default: true }) isActive: boolean;
  @Prop({ default: false }) isSample: boolean;
}

export type SalesOutletDocument = HydratedDocument<SalesOutlet>;
export const SalesOutletSchema = SchemaFactory.createForClass(SalesOutlet);
