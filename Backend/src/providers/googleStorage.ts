import { Storage } from '@google-cloud/storage';
import logger from '../config/logger.js';

export default class GoogleStorage {
  private storage: any;

  constructor() {
    this.storage = new Storage(
      {
        keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS
      }
    );
  }

  /**
   * @description upload a file to Google Cloud Storage
   * @param fileObject file object to upload
   * @param fileName file name
   * @param bucketPath bucket path
   * @returns public URL of the uploaded file
   */
  async upload(fileObject: any, fileName: string, bucketPath: string) {
    try {
      const [bucketName, ...prefixParts] = bucketPath.split('/'); // get the bucket name and the prefix
      const prefix = prefixParts.length > 0 ? prefixParts.join('/') + '/' : ''; // join the prefix

      const bucket = this.storage.bucket(bucketName); // get the bucket
      const file = bucket.file(prefix + Date.now() + '-' + fileName); // get the file

      // save the file in the bucket
      await file.save(fileObject.buffer, {
        metadata: {
          contentType: fileObject.mimetype,
        },
      });

      return file.publicUrl();
    } catch (error) {
      logger.error({ err: error, fileName, bucketPath }, '[Storage] Upload failed');
      throw error;
    }
  }

  /**
   * @description get a signed URL for a file in Google Cloud Storage
   * @param fullUrl full URL of the file
   * @param expiresIn time in seconds for which the URL should be valid
   * @returns signed URL of the file
   */
  async getSignedUrl(fullUrl: string, expiresIn: number = 3600) {
    if (!fullUrl) {
      return null;
    }

    try {
      const cleanUrl = fullUrl.split('?')[0];
      const urlMatch = cleanUrl.match(/https:\/\/storage\.googleapis\.com\/([^\/]+)\/(.+)/); // get the bucket name and the prefix
      if (!urlMatch) {
        return fullUrl; // Pass through if not a GCS URL
      }

      const bucketName = urlMatch[1]; // get the bucket name
      const destination = decodeURIComponent(urlMatch[2]); // get the destination

      const bucket = this.storage.bucket(bucketName); // get the bucket
      const file = bucket.file(destination); // get the file

      // get a signed URL for the file
      const [signedUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + expiresIn * 1000, // expiresIn is in seconds
      });

      return signedUrl;
    } catch (error) {
      logger.error({ err: error, fullUrl }, '[Storage] Failed to generate signed URL');
      return fullUrl; // Fallback to original URL
    }
  }

  /**
   * @description get a presigned upload URL for direct-to-cloud upload to Google Cloud Storage
   * @param destinationPath destination path in the bucket (e.g. "bucketName/prefix/filename.mp4")
   * @param contentType MIME type of the file (e.g. "video/mp4")
   * @param expiresIn time in seconds URL is valid (default: 900s = 15min)
   * @returns presigned upload URL and public URL
   */
  async getSignedUploadUrl(destinationPath: string, contentType: string, expiresIn: number = 900) {
    const [bucketName, ...prefixParts] = destinationPath.split('/');
    const destination = prefixParts.join('/');
    const bucket = this.storage.bucket(bucketName);
    const file = bucket.file(destination);

    try {
      const [uploadUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'write',
        expires: Date.now() + expiresIn * 1000,
        contentType,
      });

      return {
        uploadUrl,
        publicUrl: `https://storage.googleapis.com/${bucketName}/${destination}`,
      };
    } catch (error) {
      logger.error({ err: error, destinationPath, contentType }, '[Storage] Failed to generate signed upload URL');
      throw error;
    }
  }

  /**
   * @description delete a file from Google Cloud Storage
   * @param fileName file name
   * @param bucketPath bucket path
   */
  async delete(fileName: string, bucketPath: string) {
    const [bucketName, ...prefixParts] = bucketPath.split('/'); // get the bucket name and the prefix
    const prefix = prefixParts.length > 0 ? prefixParts.join('/') + '/' : ''; // join the prefix

    const bucket = this.storage.bucket(bucketName); // get the bucket
    const file = bucket.file(prefix + fileName); // get the file

    try {
      await file.delete();
    } catch (error: any) {
      if (error.code === 404) {
        logger.warn({ filePath: prefix + fileName }, 'File not found in storage, skipping deletion');
      } else {
        throw error;
      }
    }
  }

  /**
   * @description delete a folder and all its contents from Google Cloud Storage
   * @param bucketPath bucket path including folder prefix
   */
  async deleteFolder(bucketPath: string) {
    const [bucketName, ...prefixParts] = bucketPath.split('/');
    const prefix = prefixParts.length > 0 ? prefixParts.join('/') + '/' : '';

    const bucket = this.storage.bucket(bucketName);

    try {
      await bucket.deleteFiles({ prefix });
    } catch (error: any) {
      logger.warn({ err: error, bucketPath }, 'Failed to delete folder in storage');
    }
  }
}