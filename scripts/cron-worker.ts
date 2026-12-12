import cron from "node-cron";
import { purgeOrphanMediaUploads } from "@/server/lib/media-registry";
import { runDbBackupToS3 } from "@/server/jobs/db-backup-s3";

const tz = process.env.CRON_TZ ?? "Asia/Ho_Chi_Minh";
const mediaSchedule = process.env.CRON_MEDIA_PURGE_SCHEDULE ?? "0 4 * * *";
const backupSchedule = process.env.CRON_DB_BACKUP_SCHEDULE ?? "0 3 * * *";

async function runMediaPurge() {
  const result = await purgeOrphanMediaUploads();
  console.log("[cron] media purge", result);
}

async function runBackup() {
  const result = await runDbBackupToS3();
  console.log("[cron] db backup", result);
}

cron.schedule(
  backupSchedule,
  () => {
    void runBackup().catch((e) => console.error("[cron] db backup failed", e));
  },
  { timezone: tz },
);

cron.schedule(
  mediaSchedule,
  () => {
    void runMediaPurge().catch((e) => console.error("[cron] media purge failed", e));
  },
  { timezone: tz },
);

console.log(`[cron] Worker started (tz=${tz})`);
console.log(`[cron] DB backup: ${backupSchedule}`);
console.log(`[cron] Media purge: ${mediaSchedule}`);

if (process.env.CRON_RUN_ON_START === "true") {
  void runBackup();
  void runMediaPurge();
}