/**
 * Copy toàn bộ object giữa hai bucket (cross-region, cùng account).
 * Tạo bucket đích ở ap-southeast-1 trước khi chạy.
 * pnpm s3:sync-to-singapore
 */
import {
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const SOURCE_REGION = "us-east-1";
const DEST_REGION = "ap-southeast-1";

function jobsFromEnv(): { source: string; dest: string }[] {
  const mediaDest = process.env.S3_MEDIA_BUCKET?.trim();
  const backupDest = process.env.S3_DB_BACKUP_BUCKET?.trim();
  const out: { source: string; dest: string }[] = [];
  if (mediaDest) {
    out.push({ source: "vinfast-vc-media", dest: mediaDest });
  }
  if (backupDest) {
    out.push({ source: "vinfast-vc-db-backups", dest: backupDest });
  }
  return out;
}

function client(region: string) {
  return new S3Client({
    region,
    followRegionRedirects: true,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });
}

async function bucketExists(bucket: string, region: string): Promise<boolean> {
  try {
    await client(region).send(new HeadBucketCommand({ Bucket: bucket }));
    return true;
  } catch {
    return false;
  }
}

async function listAllKeys(bucket: string, region: string): Promise<string[]> {
  const c = client(region);
  const keys: string[] = [];
  let token: string | undefined;
  do {
    const page = await c.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: token,
      }),
    );
    for (const o of page.Contents ?? []) {
      if (o.Key) keys.push(o.Key);
    }
    token = page.NextContinuationToken;
  } while (token);
  return keys;
}

async function copyBucket(source: string, dest: string): Promise<number> {
  if (!(await bucketExists(dest, DEST_REGION))) {
    console.error(
      `Bucket "${dest}" chưa có ở ${DEST_REGION}. Tạo trên AWS Console rồi chạy lại.`,
    );
    return 0;
  }
  let keys: string[];
  try {
    keys = await listAllKeys(source, SOURCE_REGION);
  } catch (e) {
    console.warn(`Skip ${source} (list failed):`, (e as Error).message);
    return 0;
  }
  if (keys.length === 0) {
    console.log(`${source}: không có object`);
    return 0;
  }

  const srcClient = client(SOURCE_REGION);
  const destClient = client(DEST_REGION);
  let copied = 0;
  for (const key of keys) {
    let done = false;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const obj = await srcClient.send(
          new GetObjectCommand({ Bucket: source, Key: key }),
        );
        if (!obj.Body) {
          done = true;
          break;
        }
        const bytes = await obj.Body.transformToByteArray();
        await destClient.send(
          new PutObjectCommand({
            Bucket: dest,
            Key: key,
            Body: bytes,
            ContentType: obj.ContentType,
            CacheControl: obj.CacheControl,
            ContentDisposition: obj.ContentDisposition,
          }),
        );
        copied++;
        done = true;
        break;
      } catch (e) {
        if (attempt === 4) throw e;
        await new Promise((r) => setTimeout(r, attempt * 1500));
      }
    }
    if (!done) continue;
    if (copied % 25 === 0) {
      console.log(`  ${source} → ${dest}: ${copied}/${keys.length}`);
    }
  }
  console.log(`${source} → ${dest}: xong ${copied} object(s)`);
  return copied;
}

async function main() {
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    throw new Error("AWS credentials missing in .env");
  }
  const jobs = jobsFromEnv();
  if (jobs.length === 0) {
    throw new Error("Set S3_MEDIA_BUCKET and/or S3_DB_BACKUP_BUCKET in .env");
  }
  let total = 0;
  for (const job of jobs) {
    total += await copyBucket(job.source, job.dest);
  }
  console.log(`Tổng đã copy: ${total}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});