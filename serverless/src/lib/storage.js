import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({ region: process.env.AWS_REGION || 'us-east-2' });

export async function saveFile(key, content, contentType) {
  await s3.send(new PutObjectCommand({
    Bucket: process.env.REPORTS_BUCKET,
    Key: key,
    Body: content,
    ContentType: contentType,
  }));
  return key;
}

// URL temporal para descargar el archivo sin hacer publico el bucket.
export function signedUrl(key, expiresIn = 900) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.REPORTS_BUCKET, Key: key }), { expiresIn });
}
