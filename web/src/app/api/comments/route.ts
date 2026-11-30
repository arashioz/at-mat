import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
async function proxy(request: NextRequest) {
  if (request.method === 'POST') {
    const host = request.headers.get('host');
    const expected = host && /^(?:[a-z\d.-]+|\[[a-f\d:.]+\])(?::\d+)?$/i.test(host) ? URL.parse(`${request.nextUrl.protocol}//${host}`)?.origin : null;
    if (!expected || request.headers.get('origin') !== expected || request.headers.get('sec-fetch-site') === 'cross-site') return NextResponse.json({ message: 'مبدأ درخواست معتبر نیست.' }, { status: 403 });
  }
  try {
    let body: string | undefined;
    if (request.method === 'POST') {
      if (Number(request.headers.get('content-length') ?? 0) > 12000) return NextResponse.json({ message: 'دیدگاه بیش از حد بلند است.' }, { status: 413 });
      body = await request.text();
      if (Buffer.byteLength(body) > 12000) return NextResponse.json({ message: 'دیدگاه بیش از حد بلند است.' }, { status: 413 });
    }
    const api = (process.env.ATMAT_API_URL ?? 'http://127.0.0.1:3010/api').replace(/\/+$/, '');
    const token = request.method === 'POST' ? request.cookies.get('atmat_kitchen')?.value : null;
    const upstream = await fetch(`${api}/public/comments${request.nextUrl.search}`, { method: request.method, cache: 'no-store', signal: AbortSignal.timeout(12000), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body });
    return NextResponse.json(await upstream.json(), { status: upstream.status, headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ message: 'ارتباط با بخش دیدگاه‌ها برقرار نشد. دوباره تلاش کن.' }, { status: 503 }); }
}
export { proxy as GET, proxy as POST };
