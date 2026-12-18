import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CreateProductDto } from './dto/create-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';
import { StorageService } from '../storage/storage.service';
import { BRINE_DESCRIPTION } from '../common/brand-copy';

const brineSku = 'AT-BRINE-180';

@Injectable()
export class ProductsService implements OnModuleInit {
  constructor(@InjectModel(Product.name) private readonly productModel: Model<ProductDocument>, private storage: StorageService) {}

  async onModuleInit() {
    // Replace the previous catalog default without overwriting descriptions entered by an editor.
    await this.productModel.updateMany({
      $or: [{ flavor: 'brine' }, { sku: brineSku }],
      description: { $in: [null, '', 'تن ماهی در آب‌نمک ات‌مت، بسته‌بندی ۱۸۰ گرمی.'] },
    }, { $set: { description: BRINE_DESCRIPTION } }).exec();
  }

  private async checkImage(key?: string) {
    if (key && !(await this.storage.list()).some(image => image.key === key)) throw new BadRequestException('تصویر باید از کتابخانهٔ رسانه انتخاب شود.');
  }

  async create(dto: CreateProductDto): Promise<ProductDocument> {
    const sku = dto.sku.trim().toUpperCase();
    const exists = await this.productModel.exists({ sku });
    if (exists) throw new BadRequestException('این SKU قبلاً ثبت شده است');
    await this.checkImage(dto.imageKey);
    const description = dto.description?.trim() || (dto.flavor === 'brine' || sku === brineSku ? BRINE_DESCRIPTION : '');
    try { return await this.productModel.create({ ...dto, sku, description, price: dto.price ?? null, stockQuantity: dto.stockQuantity ?? null, unit: dto.unit || 'piece' }); }
    catch (error) { if ((error as { code?: number }).code === 11000) throw new BadRequestException('این SKU قبلاً ثبت شده است'); throw error; }
  }

  async update(id: string, dto: CreateProductDto) {
    const product = await this.findOne(id), sku = dto.sku.trim().toUpperCase();
    if (await this.productModel.exists({ sku, _id: { $ne: product._id } })) throw new BadRequestException('این SKU قبلاً ثبت شده است');
    await this.checkImage(dto.imageKey);
    product.set({ ...dto, sku, price: dto.price ?? null, stockQuantity: dto.stockQuantity ?? null, unit: dto.unit || 'piece' });
    try { return await product.save(); } catch (error) { if ((error as { code?: number }).code === 11000) throw new BadRequestException('این SKU قبلاً ثبت شده است'); throw error; }
  }

  async findAll(): Promise<ProductDocument[]> {
    return this.productModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<ProductDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('محصول پیدا نشد');
    const product = await this.productModel.findById(id).exec();
    if (!product) throw new NotFoundException('محصول پیدا نشد');
    return product;
  }
}
