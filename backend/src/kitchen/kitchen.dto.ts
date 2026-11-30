import { Transform } from 'class-transformer';
import { IsEmail, IsString, IsUUID, MaxLength, MinLength, Matches } from 'class-validator';
import { CaptchaFieldsDto } from '../common/captcha/captcha.dto';
const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
export class KitchenLoginDto extends CaptchaFieldsDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail() @MaxLength(254) email: string;
  @IsString() @MinLength(10) @MaxLength(72) password: string;
}
export class KitchenRegisterDto extends KitchenLoginDto {
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(60) name: string;
}
export class KitchenMessageDto {
  @IsUUID('4') requestId: string;
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(2000) text: string;
}
export class KitchenSaveDto {
  @IsUUID('4') conversationId: string;
  @IsUUID('4') messageId: string;
}
export class KitchenProfileDto {
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(60) name: string;
  @Transform(({ value }) => typeof value === 'string' ? value.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s()\-]/g, '') : value)
  @IsString() @Matches(/^(?:\+?\d{7,15})?$/) phone: string;
  @Transform(trim) @IsString() @MaxLength(100) city: string;
  @Transform(trim) @IsString() @MaxLength(600) bio: string;
}
