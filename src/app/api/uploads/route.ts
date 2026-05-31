import { withAuth, ok } from '@/server/api';
import { errors } from '@/server/errors';
import { getUploadProvider } from '@/lib/adapters/upload';

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_FOLDERS = ['kyc', 'gigs', 'verification', 'portfolio', 'deliveries', 'misc'];

export const POST = withAuth(async (req) => {
  const form = await req.formData();
  const file = form.get('file');
  const folder = String(form.get('folder') ?? 'misc');
  if (!(file instanceof Blob)) throw errors.badRequest('No file provided');
  if (file.size > MAX_BYTES) throw errors.badRequest('File too large (max 8MB)');

  const safeFolder = ALLOWED_FOLDERS.includes(folder) ? folder : 'misc';
  const data = Buffer.from(await file.arrayBuffer());
  const filename = file instanceof File ? file.name : 'upload';
  const result = await getUploadProvider().save({
    folder: safeFolder,
    filename,
    contentType: file.type || 'application/octet-stream',
    data,
  });
  return ok(result, 201);
});
