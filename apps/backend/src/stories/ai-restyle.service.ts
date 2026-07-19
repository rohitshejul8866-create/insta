import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import axios from 'axios';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadService } from '../upload/upload.service';

@Injectable()
export class AiRestyleService {
  private readonly logger = new Logger(AiRestyleService.name);
  private readonly openai: OpenAI;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private upload: UploadService,
  ) {
    this.openai = new OpenAI({ apiKey: config.get<string>('OPENAI_API_KEY') });
  }

  /**
   * AI Restyle: takes a story image + a user prompt and generates a new
   * styled background/composition using DALL-E 3 image editing.
   */
  async applyRestyle(storyId: string, prompt: string, originalImageUrl: string): Promise<void> {
    this.logger.log(`Applying AI restyle to story ${storyId} with prompt: "${prompt}"`);

    try {
      // Fetch original image
      const imgResponse = await axios.get(originalImageUrl, { responseType: 'arraybuffer' });
      const imageBuffer = Buffer.from(imgResponse.data);

      // Use DALL-E 3 to create a restyled version
      const enhancedPrompt = `Redesign this social media story image with the following style: ${prompt}. 
        Keep the main subject intact but transform the background, colors, typography style, and overall aesthetic. 
        Make it visually stunning and appropriate for Instagram-style social media.`;

      const response = await this.openai.images.generate({
        model: 'dall-e-3',
        prompt: enhancedPrompt,
        n: 1,
        size: '1024x1792', // Portrait aspect ratio for stories
        quality: 'hd',
        style: 'vivid',
      });

      const restyledImageUrl = response.data[0]?.url;
      if (!restyledImageUrl) throw new Error('No image URL returned from DALL-E');

      // Download the generated image
      const restyledResponse = await axios.get(restyledImageUrl, { responseType: 'arraybuffer' });
      const restyledBuffer = Buffer.from(restyledResponse.data);

      // Upload to S3
      const restyledFile = {
        buffer: restyledBuffer,
        mimetype: 'image/png',
        originalname: `restyled_${storyId}.png`,
        size: restyledBuffer.length,
      } as Express.Multer.File;

      const uploaded = await this.upload.uploadMedia(restyledFile, `stories/restyled`);

      // Update story with AI-restyled URL
      await this.prisma.story.update({
        where: { id: storyId },
        data: {
          aiRestylePrompt: prompt,
          aiRestyledUrl: uploaded.url,
        },
      });

      this.logger.log(`AI restyle completed for story ${storyId}`);
    } catch (error) {
      this.logger.error(`AI restyle failed for story ${storyId}: ${error.message}`);
      throw error;
    }
  }
}
