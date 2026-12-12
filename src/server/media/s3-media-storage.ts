import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { s3FolderForMediaKind } from "@/lib/media-upload-kind";
import type { MediaUploadKind } from "@/lib/media-upload-kind";
import type { S3MediaConfig } from "./media-env";
import type { MediaScope, MediaStorage, StoredMedia } from "./types";

export class S3MediaStorage implements MediaStorage {
  readonly driver = "s3" as const;

  private readonly client: S3Client;

  constructor(private readonly config: S3MediaConfig) {
    this.client = new S3Client({ region: config.region, followRegionRedirects: true });
  }

  private fullKey(storageKey: string): string {
    return `${this.config.keyPrefix}${storageKey}`;
  }

  async upload(
    _scope: MediaScope,
    file: { bytes: Uint8Array; fileName: string; contentType: string },
    options: { uploadId: string; mediaKind: MediaUploadKind },
  ): Promise<StoredMedia> {
    const safeName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const folder = s3FolderForMediaKind(options.mediaKind);
    const uploadId = options.uploadId.replace(/[^a-zA-Z0-9-]/g, "");
    const storageKey = `${folder}/${uploadId}/${safeName}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: this.fullKey(storageKey),
        Body: file.bytes,
        ContentType: file.contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    return {
      storageKey,
      publicUrl: this.publicUrlForKey(storageKey),
      contentType: file.contentType,
    };
  }

  resolvePublicUrl(storageKey: string): string {
    if (storageKey.startsWith("http://") || storageKey.startsWith("https://")) {
      return storageKey;
    }
    if (storageKey.startsWith("/")) return storageKey;
    return this.publicUrlForKey(storageKey.replace(/\\/g, "/"));
  }

  private publicUrlForKey(storageKey: string): string {
    const path = `${this.config.keyPrefix}${storageKey}`.replace(/\\/g, "/");
    const encoded = path
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
    return `${this.config.publicBaseUrl}/${encoded}`;
  }
}