import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

// Base class for every public form that must pass a CAPTCHA challenge.
export abstract class CaptchaFieldsDto {
  @ApiProperty({ description: 'توکن دریافتی از GET /public/captcha' })
  @IsString()
  @Length(20, 200)
  captchaToken: string;

  @ApiProperty({ description: 'پاسخ کاربر به کد امنیتی' })
  @IsString()
  @Length(1, 12)
  captchaAnswer: string;
}
