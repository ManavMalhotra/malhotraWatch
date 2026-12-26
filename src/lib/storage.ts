import "server-only";
import { env } from "cloudflare:workers";

/** Photos, films and backups live in R2. */
export const bucket = () => (env as unknown as { PHOTOS: R2Bucket }).PHOTOS;

export const videoKey = (id: string) => `videos/${id}.mp4`;
export const photoKey = (id: string) => `photos/${id}.jpg`;
