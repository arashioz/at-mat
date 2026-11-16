import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { toAsciiDigits } from '../utils/phone.util';

// Unambiguous characters only (no I, L, O, 0, 1).
const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const answerLength = 5;
const ttlMs = 5 * 60 * 1000;
const maxConsumedTokens = 5000;
const colors = ['#082438', '#5a4a2f', '#7a2d2d', '#1f5f4a'];

export interface CaptchaChallenge {
  token: string;
  svg: string;
}

@Injectable()
export class CaptchaService {
  private readonly key: Buffer;
  // Nonces of tokens that were already solved, mapped to their expiry.
  private readonly consumed = new Map<string, number>();

  constructor(config: ConfigService) {
    this.key = createHmac('sha256', config.getOrThrow<string>('JWT_SECRET')).update('captcha-v1').digest();
  }

  create(): CaptchaChallenge {
    const answer = Array.from({ length: answerLength }, () => alphabet[randomInt(alphabet.length)]).join('');
    const nonce = randomBytes(16).toString('base64url');
    const expires = Date.now() + ttlMs;
    return { token: `${nonce}.${expires}.${this.sign(nonce, expires, answer)}`, svg: render(answer) };
  }

  verify(token: unknown, answer: unknown): void {
    if (typeof token !== 'string' || typeof answer !== 'string') throw this.failure();
    const [nonce, expiresText, signature, extra] = token.split('.');
    const expires = Number(expiresText);
    if (!nonce || !signature || extra !== undefined || !Number.isSafeInteger(expires) || expires < Date.now()) {
      throw this.failure();
    }
    // One attempt per challenge: the nonce is spent before the answer is compared, so guesses cannot be retried.
    this.consume(nonce, expires);
    const normalized = toAsciiDigits(answer).replace(/\s/g, '').toUpperCase();
    const expected = Buffer.from(this.sign(nonce, expires, normalized));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw this.failure();
  }

  private consume(nonce: string, expires: number): void {
    if (this.consumed.has(nonce)) throw this.failure();
    if (this.consumed.size >= maxConsumedTokens) {
      const now = Date.now();
      for (const [key, until] of this.consumed) if (until < now) this.consumed.delete(key);
      // Still full: evict the oldest entry. Its token stays valid only until its own expiry.
      if (this.consumed.size >= maxConsumedTokens) this.consumed.delete(this.consumed.keys().next().value as string);
    }
    this.consumed.set(nonce, expires);
  }

  private sign(nonce: string, expires: number, answer: string): string {
    return createHmac('sha256', this.key).update(`${nonce}|${expires}|${answer}`).digest('base64url');
  }

  private failure(): BadRequestException {
    return new BadRequestException('کد امنیتی درست نیست. کد جدید را وارد کن.');
  }
}

function render(answer: string): string {
  const glyphs = [...answer].map((char, index) => {
    const x = 18 + index * 32 + randomInt(-3, 4);
    const y = 42 + randomInt(-5, 6);
    const angle = randomInt(-20, 21);
    const color = colors[randomInt(colors.length)];
    return `<text x="${x}" y="${y}" fill="${color}" transform="rotate(${angle} ${x} ${y})" font-family="monospace" font-size="34" font-weight="700">${char}</text>`;
  }).join('');
  const noise = Array.from({ length: 6 }, () => (
    `<line x1="${randomInt(180)}" y1="${randomInt(60)}" x2="${randomInt(180)}" y2="${randomInt(60)}" stroke="${colors[randomInt(colors.length)]}" stroke-opacity=".45" stroke-width="1.5"/>`
  )).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="60" viewBox="0 0 180 60" role="img" aria-label="کد امنیتی"><rect width="180" height="60" rx="10" fill="#f3f1e9"/>${noise}${glyphs}</svg>`;
}
