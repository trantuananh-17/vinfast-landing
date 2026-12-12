import { S3Client } from "@aws-sdk/client-s3";
import { getS3MediaConfig } from "./media-env";

let client: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!client) {
    const { region } = getS3MediaConfig();
    client = new S3Client({ region, followRegionRedirects: true });
  }
  return client;
}