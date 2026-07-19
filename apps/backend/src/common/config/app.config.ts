import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  jwtSecret: process.env.JWT_SECRET ?? 'change-me-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
  refreshSecret: process.env.REFRESH_SECRET ?? 'change-refresh-secret',
  refreshExpiresIn: process.env.REFRESH_EXPIRES_IN ?? '30d',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:19006',
  allowedOrigins: process.env.ALLOWED_ORIGINS ?? 'http://localhost:19006',
  throttleTtl: parseInt(process.env.THROTTLE_TTL ?? '60000', 10),
  throttleLimit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
  maxHashtags: parseInt(process.env.MAX_HASHTAGS ?? '5', 10),
  maxCarouselSlides: parseInt(process.env.MAX_CAROUSEL_SLIDES ?? '20', 10),
  maxReelDurationSeconds: parseInt(process.env.MAX_REEL_DURATION_SECONDS ?? '1200', 10),
  trialReelDurationHours: parseInt(process.env.TRIAL_REEL_DURATION_HOURS ?? '24', 10),
  storyExpiryHours: parseInt(process.env.STORY_EXPIRY_HOURS ?? '24', 10),
}));
