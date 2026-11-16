import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CaptchaChallenge, CaptchaService } from './captcha.service';

@ApiTags('Public Captcha')
@Controller('public/captcha')
export class CaptchaController {
  constructor(private readonly captcha: CaptchaService) {}

  @ApiOperation({ summary: 'ساخت کد امنیتی تازه برای فرم‌های عمومی' })
  @Get()
  @Header('Cache-Control', 'no-store')
  create(): CaptchaChallenge {
    return this.captcha.create();
  }
}
