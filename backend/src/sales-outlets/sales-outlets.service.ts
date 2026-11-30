import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { SalesOutletDto } from './dto/sales-outlet.dto';
import { SalesOutlet, SalesOutletDocument } from './schemas/sales-outlet.schema';

@Injectable()
export class SalesOutletsService {
  constructor(@InjectModel(SalesOutlet.name) private readonly model: Model<SalesOutletDocument>) {}

  findAll() { return this.model.find().sort({ isActive: -1, name: 1 }).lean().exec(); }

  create(dto: SalesOutletDto) {
    return this.model.create({ ...dto, isActive: dto.isActive ?? true, isSample: dto.isSample ?? false });
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('مرکز فروش پیدا نشد.');
    const outlet = await this.model.findById(id).exec();
    if (!outlet) throw new NotFoundException('مرکز فروش پیدا نشد.');
    return outlet;
  }

  async update(id: string, dto: SalesOutletDto) {
    const outlet = await this.findOne(id);
    outlet.set(dto);
    return outlet.save();
  }
}
