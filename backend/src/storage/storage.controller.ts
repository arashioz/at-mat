import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  ParseFilePipe,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ContentRequest, ImageUploadAuthGuard } from '../content-keys/content-key.guard';
import { RequireContentScope } from '../content-keys/content-scopes';
import { MAX_CONTENT_IMAGE_SIZE } from './content-image';
import { UploadImageDto } from './dto/upload-image.dto';
import { ImageCategory, ImageEntry, StorageService } from './storage.service';

@ApiTags('Storage (Images)')
@ApiBearerAuth()
@Controller('storage/images')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @ApiOperation({ summary: 'آپلود عکس در یک دسته‌بندی (ادمین، مدیر فروش، بازاریاب)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'category'],
      properties: {
        file: { type: 'string', format: 'binary' },
        category: { type: 'string', enum: ['products', 'customers', 'branding', 'general'] },
        description: { type: 'string' },
      },
    },
  })
  @Post()
  @UseGuards(ImageUploadAuthGuard)
  @RequireContentScope('images:upload')
  @Roles(Role.ADMIN, Role.SALES_MANAGER, Role.MARKETER)
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: MAX_CONTENT_IMAGE_SIZE } }))
  upload(
    @UploadedFile(new ParseFilePipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST })) file: Express.Multer.File,
    @Body() dto: UploadImageDto,
    @Req() request: ContentRequest,
  ): Promise<ImageEntry & { width?: number; height?: number }> {
    if (request.contentOwnerId) {
      if (dto.category !== 'general') throw new BadRequestException('Content keys can only upload to the general category.');
      if (dto.description && dto.description.length > 240) throw new BadRequestException('Description is limited to 240 characters.');
      return this.storageService.uploadEditorialImage(file.buffer, file.originalname, file.mimetype, request.contentOwnerId, dto.description);
    }
    const actor = request.user!;
    return this.storageService.upload(file, dto.category as ImageCategory, actor._id.toString(), dto.description);
  }

  @ApiOperation({ summary: 'لیست عکس‌ها (با فیلتر دسته‌بندی اختیاری)' })
  @ApiQuery({ name: 'category', required: false, enum: ['products', 'customers', 'branding', 'general'] })
  @ApiQuery({ name: 'available', required: false, enum: ['1'], description: 'فقط تصویرهایی که فایلشان در مخزن موجود است' })
  @Get()
  @UseGuards(JwtAuthGuard)
  list(@Query('category') category?: ImageCategory, @Query('available') available?: string): Promise<ImageEntry[]> {
    return this.storageService.list(category, available === '1');
  }

  @ApiOperation({ summary: 'حذف عکس (فقط ادمین)' })
  @ApiQuery({ name: 'key', required: true, description: 'کلید عکس، مثلاً products/uuid.jpg' })
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Query('key') key: string): Promise<void> {
    return this.storageService.remove(key);
  }
}
