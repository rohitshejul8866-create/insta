import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class HashtagLimitPipe implements PipeTransform {
  private readonly maxHashtags: number;

  constructor(private config: ConfigService) {
    this.maxHashtags = this.config.get<number>('app.maxHashtags', 5);
  }

  transform(value: any) {
    if (!value?.hashtags) return value;

    const hashtags: string[] = value.hashtags;
    if (hashtags.length > this.maxHashtags) {
      throw new BadRequestException(
        `Maximum ${this.maxHashtags} hashtags allowed per post. You provided ${hashtags.length}.`,
      );
    }

    // Normalize: lowercase, strip leading #
    value.hashtags = hashtags.map((tag) =>
      tag.toLowerCase().replace(/^#/, '').trim(),
    );

    return value;
  }
}
