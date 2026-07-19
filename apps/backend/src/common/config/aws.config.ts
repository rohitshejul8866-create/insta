import { registerAs } from '@nestjs/config';

export default registerAs('aws', () => ({
  region: process.env.AWS_REGION ?? 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  s3Bucket: process.env.AWS_S3_BUCKET ?? 'insta-clone-media',
  cloudfrontDomain: process.env.CLOUDFRONT_DOMAIN,
  mediaConvertEndpoint: process.env.MEDIACONVERT_ENDPOINT,
  mediaConvertRole: process.env.MEDIACONVERT_ROLE_ARN,
}));
