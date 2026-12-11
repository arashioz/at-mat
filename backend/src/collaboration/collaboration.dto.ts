import { Transform, Type, type TransformFnParams } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, IsUrl, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { CaptchaFieldsDto } from '../common/captcha/captcha.dto';
import { collaborationKinds, employmentAreas, feedbackTypes, isApplicationKind, satisfactionRatings, type CollaborationKind, type FeedbackType } from '../common/collaboration';
import { normalizePhone, PHONE_REGEX } from '../common/utils/phone.util';
import { SALES_PRODUCT_SLUGS } from '../sales-outlets/sales-outlets.catalog';

const trim = ({ value }: TransformFnParams) => typeof value === 'string' ? value.trim() : value;

export class CreateCollaborationDto extends CaptchaFieldsDto {
  @IsUUID('4')
  requestId: string;

  @IsIn(collaborationKinds)
  kind: CollaborationKind;

  @Transform(trim)
  @ValidateIf((request: CreateCollaborationDto, value) => isApplicationKind(request.kind) || value !== undefined)
  @IsString()
  @MinLength(2, { message: 'نام و نام خانوادگی را وارد کنید.' })
  @MaxLength(100)
  name?: string;

  @Transform(({ value }) => typeof value === 'string' ? normalizePhone(value) : value)
  @ValidateIf((request: CreateCollaborationDto, value) => isApplicationKind(request.kind) || value !== undefined)
  @Matches(PHONE_REGEX, { message: 'شمارهٔ موبایل را با ۰۹ یا ‎+۹۸ وارد کنید.' })
  phone?: string;

  @Transform(trim)
  @ValidateIf((request: CreateCollaborationDto, value) => isApplicationKind(request.kind) || value !== undefined)
  @IsString()
  @MinLength(2, { message: 'شهر را وارد کنید.' })
  @MaxLength(100)
  city?: string;

  @Transform(trim)
  @IsOptional()
  @IsEmail({}, { message: 'نشانی ایمیل معتبر وارد کنید.' })
  @MaxLength(150)
  email?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  company?: string;

  @ValidateIf((request: CreateCollaborationDto) => request.kind === 'employment' || request.jobArea !== undefined)
  @IsIn(employmentAreas, { message: 'حوزهٔ کاری موردنظر را انتخاب کنید.' })
  jobArea?: string;

  @Transform(trim)
  @IsOptional()
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true, disallow_auth: true }, { message: 'لینک رزومه را به صورت یک نشانی معتبر وارد کنید.' })
  @MaxLength(800)
  resumeUrl?: string;

  @ValidateIf((request: CreateCollaborationDto, value) => request.kind === 'satisfaction' || value !== undefined)
  @IsIn(satisfactionRatings, { message: 'امتیاز رضایت را از ۱ تا ۵ انتخاب کنید.' })
  rating?: number;

  @ValidateIf((request: CreateCollaborationDto, value) => request.kind === 'feedback' || value !== undefined)
  @IsIn(feedbackTypes, { message: 'نوع پیام را انتخاب کنید.' })
  feedbackType?: FeedbackType;

  @IsOptional()
  @IsIn(SALES_PRODUCT_SLUGS)
  productSlug?: string;

  @Transform(trim)
  @ValidateIf((request: CreateCollaborationDto, value) => request.kind !== 'satisfaction' || value !== undefined)
  @IsString()
  @MinLength(10, { message: 'توضیحات را در دست‌کم ۱۰ نویسه بنویسید.' })
  @MaxLength(1600)
  details?: string;
}

export class CollaborationListDto {
  @IsOptional()
  @IsIn(collaborationKinds)
  kind?: CollaborationKind;

  @IsOptional()
  @IsIn(['new', 'reviewed'])
  status?: 'new' | 'reviewed';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page?: number;
}

export class ReviewCollaborationDto {
  @IsBoolean()
  reviewed: boolean;
}
