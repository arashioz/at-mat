import { NextResponse } from 'next/server';

/** Resolve the actual object storage endpoint (scheme + host:port only). */
function resolveStorageEndpoint(): string {
	const raw = process.env.MINIO_ENDPOINT ?? process.env.ATMAT_MEDIA_URL ?? 'http://127.0.0.1:9000';
	try {
		const u = new URL(raw);
		return `${u.protocol}//${u.host}`;
	} catch {
		return raw.replace(/\//, '');
	}
}

const STORAGE_URL = resolveStorageEndpoint();
const MINIO_BUCKET = process.env.MINIO_BUCKET ?? 'at-mat-assets';

/** Proxies media requests to MinIO/S3 with proper CORS headers. */
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ path: string[] }> },
) {
	const key = (await params).path.join('/');
	if (!key || !/^[A-Za-z0-9_.-]+$/.test(key)) {
		return new NextResponse('Invalid path', { status: 400 });
	}

	const url = `${STORAGE_URL}/${MINIO_BUCKET}/${key}`;

	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
		if (!response.ok) return new NextResponse('Asset not found', { status: 404 });
		const blob = await response.blob();
		const headers = new Headers({
			'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
			'Cache-Control': 'public, max-age=31536000, immutable',
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'GET, OPTIONS',
			'Access-Control-Allow-Headers': '*',
		});
		return new NextResponse(blob, { status: 200, headers });
	} catch {
		return new NextResponse('Media unavailable', { status: 502 });
	}
}

export async function OPTIONS() {
	return new NextResponse(null, {
		headers: {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'GET, OPTIONS',
			'Access-Control-Allow-Headers': '*',
		},
	});
}
