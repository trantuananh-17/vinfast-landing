import { Queue } from "bullmq";
import { isRcloneBackupEnabled } from "@/server/backup/rclone";
import { getRedisConnection } from "@/server/queue/connection";
import {
  QUEUE_CLOUD_BACKUP,
  type CloudBackupJobData,
} from "@/server/queue/names";

let cloudQueue: Queue<CloudBackupJobData> | null = null;

function getCloudBackupQueue(): Queue<CloudBackupJobData> {
  cloudQueue ??= new Queue<CloudBackupJobData>(QUEUE_CLOUD_BACKUP, {
    connection: getRedisConnection(),
    defaultJobOptions: {
      attempts: Number(process.env.CLOUD_BACKUP_JOB_ATTEMPTS ?? "5"),
      backoff: {
        type: "exponential",
        delay: Number(process.env.CLOUD_BACKUP_BACKOFF_MS ?? "60000"),
      },
      removeOnComplete: 200,
      removeOnFail: 500,
    },
  });
  return cloudQueue;
}

export async function enqueueMediaCloudBackup(
  storageKey: string,
): Promise<void> {
  if (!isRcloneBackupEnabled()) return;
  try {
    await getCloudBackupQueue().add(
      "media",
      { type: "media-file", storageKey },
      { jobId: `media-${storageKey.replace(/[/\\]/g, "_")}-${Date.now()}` },
    );
  } catch (e) {
    console.warn("[queue] enqueue media backup failed", e);
  }
}

export async function enqueueDbCloudBackup(
  localFileName: string,
  slot: number,
): Promise<void> {
  if (!isRcloneBackupEnabled()) return;
  try {
    await getCloudBackupQueue().add(
      "db",
      { type: "db-file", localFileName, slot },
      { jobId: `db-slot-${slot}-${Date.now()}` },
    );
  } catch (e) {
    console.warn("[queue] enqueue db backup failed", e);
  }
}