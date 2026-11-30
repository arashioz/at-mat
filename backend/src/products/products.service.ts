import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CreateProductDto } from './dto/create-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class ProductsService {
  constructor(@InjectModel(Product.name) private readonly productModel: Model<ProductDocument>, private storage: StorageService) {}
  private async checkImage(key?: string) {
    if (key && !(await this.storage.list()).some(image => image.key === key)) throw new BadRequestException('تصویر باید از کتابخانهٔ رسانه انتخاب شود.');
  }

  async create(dto: CreateProductDto): Promise<ProductDocument> {
    const sku = dto.sku.trim().toUpperCase();
    const exists = await this.productModel.exists({ sku });
    if (exists) throw new BadRequestException('این SKU قبلاً ثبت شده است');
    await this.checkImage(dto.imageKey);
    try { return await this.productModel.create({ ...dto, sku, price: dto.price ?? null, stockQuantity: dto.stockQuantity ?? null, unit: dto.unit || 'piece' }); }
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
