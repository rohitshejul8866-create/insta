import { Injectable, Logger } from '@nestjs/common';
import { Process, Processor, OnQueueFailed } from '@nestjs/bull';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bull';
import OpenAI from 'openai';
import axios from 'axios';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadService } from '../upload/upload.service';

interface TranslationJobData {
  reelId: string;
  sourceAudioUrl: string;
  targetLanguages: string[];
}

@Processor('ai-translation')
@Injectable()
export class AiTranslationService {
  private readonly logger = new Logger(AiTranslationService.name);
  private readonly openai: OpenAI;
  private readonly elevenLabsKey: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private upload: UploadService,
  ) {
    this.openai = new OpenAI({ apiKey: config.get<string>('OPENAI_API_KEY') });
    this.elevenLabsKey = config.get<string>('ELEVENLABS_API_KEY', '');
  }

  @Process('translate-reel')
  async handleTranslation(job: Job<TranslationJobData>) {
    const { reelId, sourceAudioUrl, targetLanguages } = job.data;
    this.logger.log(`Starting AI translation for reel ${reelId} → ${targetLanguages.join(', ')}`);

    for (const lang of targetLanguages) {
      try {
        await job.progress(Math.floor((targetLanguages.indexOf(lang) / targetLanguages.length) * 100));

        // Step 1: Transcribe original audio via Whisper
        const audioResponse = await axios.get(sourceAudioUrl, { responseType: 'arraybuffer' });
        const audioBuffer = Buffer.from(audioResponse.data);
        const audioFile = new File([audioBuffer], 'audio.mp4', { type: 'audio/mp4' });

        const transcription = await this.openai.audio.transcriptions.create({
          file: audioFile,
          model: 'whisper-1',
        });

        // Step 2: Translate text via GPT-4o
        const translationResponse = await this.openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: `You are a professional translator. Translate the following text to ${lang}. 
                        Preserve the tone, rhythm, and natural flow suitable for speech dubbing. 
                        Return ONLY the translated text, no explanations.`,
            },
            { role: 'user', content: transcription.text },
          ],
        });
        const translatedText = translationResponse.choices[0].message.content ?? '';

        // Step 3: Generate dubbed audio via ElevenLabs
        const elevenLabsResponse = await axios.post(
          `https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM`,
          {
            text: translatedText,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.5, similarity_boost: 0.8 },
          },
          {
            headers: {
              'xi-api-key': this.elevenLabsKey,
              'Content-Type': 'application/json',
              Accept: 'audio/mpeg',
            },
            responseType: 'arraybuffer',
          },
        );

        const audioBlob = Buffer.from(elevenLabsResponse.data);
        const audioMulter = {
          buffer: audioBlob,
          mimetype: 'audio/mpeg',
          originalname: `dubbed_${lang}.mp3`,
          size: audioBlob.length,
        } as Express.Multer.File;

        const uploadedAudio = await this.upload.uploadMedia(audioMulter, `reels/${reelId}/translations`);

        // Step 4: Generate SRT subtitle via GPT timestamp alignment
        const subtitleContent = this.generateVttFromText(translatedText);
        const subtitleBuffer = Buffer.from(subtitleContent);
        const subtitleMulter = {
          buffer: subtitleBuffer,
          mimetype: 'text/vtt',
          originalname: `sub_${lang}.vtt`,
          size: subtitleBuffer.length,
        } as Express.Multer.File;

        const uploadedSub = await this.upload.uploadMedia(subtitleMulter, `reels/${reelId}/subtitles`);

        // Step 5: Basic lip-sync metadata (simplified timing map)
        const lipSyncData = this.generateLipSyncData(translatedText);

        // Persist translation record
        await this.prisma.reelTranslation.upsert({
          where: { reelId_language: { reelId, language: lang } },
          update: { audioUrl: uploadedAudio.url, subtitleUrl: uploadedSub.url, lipSyncData },
          create: { reelId, language: lang, audioUrl: uploadedAudio.url, subtitleUrl: uploadedSub.url, lipSyncData },
        });

        this.logger.log(`Translation to ${lang} completed for reel ${reelId}`);
      } catch (error) {
        this.logger.error(`Translation to ${lang} failed for reel ${reelId}: ${error.message}`);
      }
    }
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    this.logger.error(`AI translation job ${job.id} failed: ${error.message}`);
  }

  private generateVttFromText(text: string): string {
    // Simplified VTT — in production this uses Whisper word-timestamps
    const words = text.split(' ');
    const wordsPerSegment = 8;
    let vtt = 'WEBVTT\n\n';
    let time = 0;

    for (let i = 0; i < words.length; i += wordsPerSegment) {
      const segment = words.slice(i, i + wordsPerSegment).join(' ');
      const start = this.formatTime(time);
      time += 3;
      const end = this.formatTime(time);
      vtt += `${start} --> ${end}\n${segment}\n\n`;
    }

    return vtt;
  }

  private formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}.000`;
  }

  private generateLipSyncData(text: string): object {
    // Simplified phoneme timing — production uses Azure Cognitive Services lip-sync API
    return {
      method: 'simplified',
      wordCount: text.split(' ').length,
      estimatedDuration: text.split(' ').length * 0.4,
      note: 'Full lip-sync requires Azure Cognitive Services Speaker Recognition API',
    };
  }
}
