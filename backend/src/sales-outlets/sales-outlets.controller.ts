import { Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { SalesOutletDto } from './dto/sales-outlet.dto';
import { SALES_PRODUCTS } from './sales-outlets.catalog';
import { SalesOutletsService } from './sales-outlets.service';

@ApiTags('Sales outlets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.SALES_MANAGER, Role.MARKETER, Role.DISTRIBUTION_AGENT)
@Controller('sales-outlets')
export class SalesOutletsController {
  constructor(private readonly service: SalesOutletsService) {}

  @Get('catalog') @ApiOperation({ summary: 'محصولات قابل عرضه در مراکز فروش' })
  catalog() { return SALES_PRODUCTS; }

  @Get() @ApiOperation({ summary: 'فهرست مراکز فروش و پخش' })
  findAll() { return this.service.findAll(); }

  @Get(':id') @ApiOperation({ summary: 'مشخصات مرکز فروش' })
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Post() @Roles(Role.ADMIN, Role.SALES_MANAGER)
  @ApiOperation({ summary: 'ثبت مرکز فروش یا پخش' })
  create(@Body() dto: SalesOutletDto) { return this.service.create(dto); }

  @Put(':id') @Roles(Role.ADMIN, Role.SALES_MANAGER)
  @ApiOperation({ summary: 'ویرایش مشخصات، محصولات و موقعیت مرکز' })
  update(@Param('id') id: string, @Body() dto: SalesOutletDto) { return this.service.update(id, dto); }
}
