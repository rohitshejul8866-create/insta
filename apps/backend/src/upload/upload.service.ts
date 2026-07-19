import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

export interface UploadedMedia {
  url: string;
  thumbnailUrl?: string;
  mediaType: 'IMAGE' | 'VIDEO';
  width?: number;
  height?: number;
  duration?: number;
  key: string;
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly cdnDomain: string;

  constructor(
    private config: ConfigService,
    @InjectQueue('video-processing') private videoQueue: Queue,
  ) {
    this.s3 = new S3Client({
      region: config.get<string>('aws.region', 'us-east-1'),
      credentials: {
        accessKeyId: config.get<string>('aws.accessKeyId', ''),
        secretAccessKey: config.get<string>('aws.secretAccessKey', ''),
      },
    });
    this.bucket = config.get<string>('aws.s3Bucket', 'insta-clone-media');
    this.cdnDomain = config.get<string>('aws.cloudfrontDomain', '');
  }

  async uploadMedia(
    file: Express.Multer.File,
    folder: string,
    index = 0,
  ): Promise<UploadedMedia> {
    const isVideo = file.mimetype.startsWith('video/');
    const isImage = file.mimetype.startsWith('image/');

    if (!isVideo && !isImage) {
      throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
    }

    const ext = file.originalname.split('.').pop() ?? (isVideo ? 'mp4' : 'jpg');
    const key = `${folder}/${uuidv4()}-${index}.${ext}`;

    if (isImage) {
      return this.uploadImage(file, key);
    } else {
      return this.uploadRawVideo(file, key);
    }
  }

  private async uploadImage(
    file: Express.Multer.File,
    key: string,
  ): Promise<UploadedMedia> {
    // Compress and get metadata with sharp
    const image = sharp(file.buffer);
    const metadata = await image.metadata();

    // Compress to WebP for images >500KB
    let buffer = file.buffer;
    if (file.size > 512000) {
      buffer = await image.webp({ quality: 82 }).toBuffer();
    }

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: file.size > 512000 ? 'image/webp' : file.mimetype,
        CacheControl: 'max-age=31536000',
      }),
    );

    // Thumbnail
    const thumbKey = key.replace(/(\.[^.]+)$/, '_thumb$1');
    const thumbBuffer = await image.resize(400, 400, { fit: 'cover' }).webp({ quality: 60 }).toBuffer();
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: thumbKey,
        Body: thumbBuffer,
        ContentType: 'image/webp',
      }),
    );

    return {
      url: this.cdnUrl(key),
      thumbnailUrl: this.cdnUrl(thumbKey),
      mediaType: 'IMAGE',
      width: metadata.width,
      height: metadata.height,
      key,
    };
  }

  private async uploadRawVideo(
    file: Express.Multer.File,
    key: string,
  ): Promise<UploadedMedia> {
    // Upload raw video — processing job will convert to HLS
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    // Enqueue video processing (MediaConvert → HLS)
    await this.videoQueue.add(
      'process-video',
      { key, bucket: this.bucket },
      { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
    );

    return {
      url: this.cdnUrl(key),
      mediaType: 'VIDEO',
      key,
    };
  }

  async generatePresignedUrl(key: string, expiresInSeconds = 3600): Promise<string> {
    const command = new PutObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.s3, command, { expiresIn: expiresInSeconds });
  }

  async deleteMedia(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  private cdnUrl(key: string): string {
    if (this.cdnDomain) return `https://${this.cdnDomain}/${key}`;
    return `https://${this.bucket}.s3.amazonaws.com/${key}`;
  }
}
