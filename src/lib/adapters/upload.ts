/**
 * File uploads behind an adapter. Dev default writes to public/uploads (served
 * statically). S3 implementation does a real AWS SigV4 PutObject (works with AWS
 * S3, Cloudflare R2, MinIO via S3_ENDPOINT).
 */
import { env } from '@/lib/env';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, createHmac } from 'node:crypto';

export interface UploadInput {
  folder: string;
  filename: string;
  contentType: string;
  data: Buffer;
}

export interface UploadResult {
  url: string;
  key: string;
}

export interface UploadProvider {
  readonly name: string;
  save(input: UploadInput): Promise<UploadResult>;
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

class LocalUploadProvider implements UploadProvider {
  readonly name = 'local';
  async save(input: UploadInput): Promise<UploadResult> {
    const key = `${input.folder}/${Date.now()}-${safeName(input.filename)}`;
    const abs = join(process.cwd(), env.UPLOAD_LOCAL_DIR, key);
    await mkdir(join(abs, '..'), { recursive: true });
    await writeFile(abs, input.data);
    const publicBase = env.UPLOAD_LOCAL_DIR.replace(/^public/, '');
    return { key, url: `${publicBase}/${key}` };
  }
}

function sha256Hex(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}
function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

class S3UploadProvider implements UploadProvider {
  readonly name = 's3';

  async save(input: UploadInput): Promise<UploadResult> {
    const region = env.S3_REGION ?? 'us-east-1';
    const bucket = env.S3_BUCKET ?? '';
    const key = `${input.folder}/${Date.now()}-${safeName(input.filename)}`;
    const host = env.S3_ENDPOINT
      ? new URL(env.S3_ENDPOINT).host
      : `${bucket}.s3.${region}.amazonaws.com`;
    const endpoint = env.S3_ENDPOINT
      ? `${env.S3_ENDPOINT.replace(/\/$/, '')}/${bucket}/${key}`
      : `https://${host}/${key}`;

    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256Hex(input.data);

    const canonicalHeaders =
      `content-type:${input.contentType}\nhost:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = `PUT\n/${env.S3_ENDPOINT ? `${bucket}/` : ''}${key}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
    const scope = `${dateStamp}/${region}/s3/aws4_request`;
    const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256Hex(canonicalRequest)}`;

    const kDate = hmac(`AWS4${env.S3_SECRET_ACCESS_KEY ?? ''}`, dateStamp);
    const kRegion = hmac(kDate, region);
    const kService = hmac(kRegion, 's3');
    const kSigning = hmac(kService, 'aws4_request');
    const signature = createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');
    const authorization = `AWS4-HMAC-SHA256 Credential=${env.S3_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const res = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        'Content-Type': input.contentType,
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        Authorization: authorization,
      },
      body: new Uint8Array(input.data),
    });
    if (!res.ok) throw new Error(`S3 upload failed: ${res.status}`);
    return { key, url: endpoint };
  }
}

let cached: UploadProvider | undefined;
export function getUploadProvider(): UploadProvider {
  if (cached) return cached;
  cached = env.UPLOAD_PROVIDER === 's3' ? new S3UploadProvider() : new LocalUploadProvider();
  return cached;
}
