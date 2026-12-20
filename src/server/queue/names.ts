export const QUEUE_CLOUD_BACKUP = "cloud-backup";

export type MediaCloudBackupJob = {
  type: "media-file";
  storageKey: string;
};

export type DbCloudBackupJob = {
  type: "db-file";
  localFileName: string;
  slot: number;
};

export type CloudBackupJobData = MediaCloudBackupJob | DbCloudBackupJob;