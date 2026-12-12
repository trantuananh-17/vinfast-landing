import { runDbBackupToS3 } from "@/server/jobs/db-backup-s3";

runDbBackupToS3()
  .then((r) => {
    console.log("db-backup", r);
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });