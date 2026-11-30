import { createHmac, randomUUID } from 'node:crypto';
// Synthetic challenges for our own local integration server, never used by product code.
export function localCaptcha(secret) {
  if (!secret) throw new Error('Run local integration tests with --env-file=backend/.env.');
  const nonce = randomUUID(), expires = Date.now() + 60000, answer = 'QA234';
  const key = createHmac('sha256', secret).update('captcha-v1').digest();
  return { captchaToken: `${nonce}.${expires}.${createHmac('sha256', key).update(`${nonce}|${expires}|${answer}`).digest('base64url')}`, captchaAnswer: answer };
}
