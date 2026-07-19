import { Process, Processor, OnQueueFailed, OnQueueCompleted } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bull';
import * as AWS from 'aws-sdk';

@Processor('video-processing')
export class VideoProcessingConsumer {
  private readonly logger = new Logger(VideoProcessingConsumer.name);
  private readonly mediaConvert: AWS.MediaConvert;

  constructor(private config: ConfigService) {
    this.mediaConvert = new AWS.MediaConvert({
      endpoint: config.get<string>('aws.mediaConvertEndpoint'),
      region: config.get<string>('aws.region', 'us-east-1'),
      credentials: {
        accessKeyId: config.get<string>('aws.accessKeyId', ''),
        secretAccessKey: config.get<string>('aws.secretAccessKey', ''),
      },
    });
  }

  @Process('process-video')
  async handleVideoProcessing(job: Job<{ key: string; bucket: string }>) {
    const { key, bucket } = job.data;
    this.logger.log(`Processing video: ${key}`);

    const outputPrefix = key.replace(/\.[^.]+$/, '');

    // AWS MediaConvert job: creates HLS (adaptive bitrate) output
    const params: AWS.MediaConvert.CreateJobRequest = {
      Role: this.config.get<string>('aws.mediaConvertRole', ''),
      Settings: {
        Inputs: [
          {
            FileInput: `s3://${bucket}/${key}`,
            AudioSelectors: { 'Audio Selector 1': { DefaultSelection: 'DEFAULT' } },
            VideoSelector: {},
          },
        ],
        OutputGroups: [
          {
            Name: 'HLS Group',
            OutputGroupSettings: {
              Type: 'HLS_GROUP_SETTINGS',
              HlsGroupSettings: {
                Destination: `s3://${bucket}/${outputPrefix}/hls/`,
                SegmentLength: 6,
                MinSegmentLength: 0,
              },
            },
            Outputs: [
              // 1080p
              this.hlsOutput('1080p', 1920, 1080, 5000000, 192000),
              // 720p
              this.hlsOutput('720p', 1280, 720, 2500000, 128000),
              // 480p
              this.hlsOutput('480p', 854, 480, 1000000, 96000),
              // 360p (mobile)
              this.hlsOutput('360p', 640, 360, 500000, 96000),
            ],
          },
        ],
      },
    };

    await this.mediaConvert.createJob(params).promise();
    this.logger.log(`MediaConvert job submitted for: ${key}`);
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    this.logger.error(`Video processing failed for job ${job.id}: ${error.message}`);
  }

  @OnQueueCompleted()
  onCompleted(job: Job) {
    this.logger.log(`Video processing completed for job ${job.id}`);
  }

  private hlsOutput(
    nameModifier: string,
    width: number,
    height: number,
    videoBitrate: number,
    audioBitrate: number,
  ): AWS.MediaConvert.Output {
    return {
      NameModifier: `_${nameModifier}`,
      ContainerSettings: { Container: 'M3U8', M3u8Settings: {} },
      VideoDescription: {
        Width: width,
        Height: height,
        CodecSettings: {
          Codec: 'H_264',
          H264Settings: {
            Bitrate: videoBitrate,
            RateControlMode: 'CBR',
            CodecProfile: 'HIGH',
            CodecLevel: 'AUTO',
          },
        },
      },
      AudioDescriptions: [
        {
          CodecSettings: {
            Codec: 'AAC',
            AacSettings: { Bitrate: audioBitrate, CodingMode: 'CODING_MODE_2_0', SampleRate: 48000 },
          },
        },
      ],
    };
  }
}
