import RedisClient from './redis.js';

/**
 * @interface StorageProvider
 * upload(file, name, bucket): Promise<string>
 * delete(name, bucket): Promise<void>
 */

const DEFAULT_SIGNED_URL_TTL = 3600; // seconds; matches the provider's default signing expiry
const SIGNED_URL_CACHE_BUFFER = 600; // seconds; refresh ahead of expiry so a cached URL always has validity left

export default class StorageStrategy {
  private storage: any;

  constructor() {
    this.storage = null;
  }

  /**
   * @description set storage provider
   * @param storage storage provider
   */
  setStorage(storage: any) {
    this.storage = storage;
  }

  /**
   * @description upload file to storage
   * @param file file to upload
   * @param name file name
   * @param bucket bucket name
   */
  async upload(file: any, name: string, bucket: string) {
    if (!this.storage) {
      throw new Error('Storage provider not initialized');
    }

    return await this.storage.upload(file, name, bucket);
  }

  /**
   * @description delete file from storage
   * @param name file name
   * @param bucket bucket name
   */
  async delete(name: string, bucket: string) {
    if (!this.storage) {
      throw new Error('Storage provider not initialized');
    }

    return await this.storage.delete(name, bucket);
  }

  /**
   * @description get signed URL from storage.
   *              Signed URLs are cached in Redis (keyed by object + expiry) so we don't
   *              re-sign the same object on every request. Falls back to signing directly
   *              if Redis is unavailable.
   * @param fullUrl full URL
   * @param expiresIn expiry time in seconds
   */
  async getSignedUrl(fullUrl: string, expiresIn: number = DEFAULT_SIGNED_URL_TTL) {
    if (!this.storage) {
      throw new Error('Storage provider not initialized');
    }

    if (typeof this.storage.getSignedUrl !== 'function') {
      return fullUrl; // Fallback if provider doesn't support signing
    }

    if (!fullUrl) {
      return fullUrl;
    }

    const cacheKey = `signed-url:${expiresIn}:${fullUrl}`;

    const cached = await this.getCachedUrl(cacheKey);
    if (cached) {
      return cached;
    }

    const signedUrl = await this.storage.getSignedUrl(fullUrl, expiresIn);

    // Only cache a real signing result, and expire it before the URL itself does.
    if (signedUrl && signedUrl !== fullUrl) {
      const ttl = Math.max(expiresIn - SIGNED_URL_CACHE_BUFFER, 60);
      await this.setCachedUrl(cacheKey, signedUrl, ttl);
    }

    return signedUrl;
  }

  /**
   * @description get presigned direct upload URL from storage provider
   * @param destinationPath destination path in the bucket
   * @param contentType MIME type of the file
   * @param expiresIn expiry in seconds
   */
  async getSignedUploadUrl(destinationPath: string, contentType: string, expiresIn?: number) {
    if (!this.storage) {
      throw new Error('Storage provider not initialized');
    }

    if (typeof this.storage.getSignedUploadUrl !== 'function') {
      throw new Error('Current storage provider does not support direct upload URLs');
    }

    return await this.storage.getSignedUploadUrl(destinationPath, contentType, expiresIn);
  }

  /**
   * @description read a cached signed URL, tolerating Redis being unavailable
   */
  private async getCachedUrl(key: string) {
    try {
      return await RedisClient.getInstance().get(key);
    } catch {
      return null; // cache miss / Redis down -> sign directly
    }
  }

  /**
   * @description store a signed URL in cache, tolerating Redis being unavailable
   */
  private async setCachedUrl(key: string, value: string, ttlSeconds: number) {
    try {
      await RedisClient.getInstance().set(key, value, ttlSeconds);
    } catch {
      // Redis unavailable -> proceed without caching
    }
  }

  /**
   * @description delete folder from storage
   * @param bucketPath bucket path
   */
  async deleteFolder(bucketPath: string) {
    if (!this.storage) {
      throw new Error('Storage provider not initialized');
    }

    if (typeof this.storage.deleteFolder === 'function') {
      return await this.storage.deleteFolder(bucketPath);
    }
  }
}