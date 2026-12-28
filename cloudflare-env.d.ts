declare namespace Cloudflare {
  interface Env {
    ATLAS_OWNER_EMAIL?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
