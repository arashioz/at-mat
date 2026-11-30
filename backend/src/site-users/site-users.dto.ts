import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { PageDto } from '../common/dto/page.dto';
import { KitchenProfileDto } from '../kitchen/kitchen.dto';
export class SiteUsersQueryDto extends PageDto {
  @IsOptional() @IsString() @MaxLength(120) q?: string;
  @IsOptional() @IsIn(['registered', 'guest', 'all']) kind?: string;
  @IsOptional() @IsIn(['active', 'blocked', 'all']) status?: string;
}
export class UpdateSiteUserDto extends KitchenProfileDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail() @MaxLength(254) email?: string;
  @IsBoolean() isActive: boolean;
  @IsString() @MaxLength(2000) adminNote: string;
}
