import { reconcileCloudBackupJobs } from "@/server/lib/cloud-backup-jobs";

reconcileCloudBackupJobs()
  .then((r) => {
    console.log("cloud-backup-reconcile", r);
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });