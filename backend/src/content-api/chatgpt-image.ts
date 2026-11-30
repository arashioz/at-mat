import { BadGatewayException, BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { MAX_CONTENT_IMAGE_SIZE } from '../storage/content-image';

export async function downloadChatGptImage(link: string): Promise<Buffer> {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    throw new BadRequestException('A valid ChatGPT file reference is required.');
  }
  if (url.origin !== 'https://files.oaiusercontent.com' || url.username || url.password
    || url.hash || !/^\/file-[A-Za-z0-9_-]+$/.test(url.pathname)) {
    throw new BadRequestException('A valid ChatGPT file reference is required.');
  }

  const failedDownload = () => new BadGatewayException('Could not download the ChatGPT file. Attach it again and retry.');
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      throw failedDownload();
    }

    const reader = response.body.getReader();
    try {
      const chunks: Buffer[] = [];
      let length = 0;
      if (Number(response.headers.get('content-length')) > MAX_CONTENT_IMAGE_SIZE) throw new PayloadTooLargeException();
      while (true) {
        const { value, done } = await reader.read();
        if (done) return Buffer.concat(chunks, length);
        length += value.byteLength;
        if (length > MAX_CONTENT_IMAGE_SIZE) throw new PayloadTooLargeException();
        chunks.push(Buffer.from(value));
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  } catch (error) {
    if (error instanceof PayloadTooLargeException || error instanceof BadGatewayException) throw error;
    throw failedDownload();
  }
}
