import { Injectable, Logger, Inject, OnModuleInit } from '@nestjs/common';
import { Client } from '@elastic/elasticsearch';
import { ELASTICSEARCH_CLIENT } from './elasticsearch.module';
import { PrismaService } from '../common/prisma/prisma.service';

export interface SearchResult {
  type: 'post' | 'reel' | 'user' | 'hashtag';
  id: string;
  score: number;
  data: any;
}

@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    @Inject(ELASTICSEARCH_CLIENT) private es: Client,
    private prisma: PrismaService,
  ) {}

  async onModuleInit() {
    await this.ensureIndices();
  }

  /**
   * Core search: keyword + caption text + on-screen OCR text.
   * De-emphasizes hashtags in favor of rich caption text.
   */
  async search(query: string, type?: string, page = 1, limit = 20): Promise<SearchResult[]> {
    const from = (page - 1) * limit;

    const indices = type === 'user'
      ? ['ic_users']
      : type === 'hashtag'
      ? ['ic_hashtags']
      : ['ic_posts', 'ic_reels', 'ic_users'];

    const response = await this.es.search({
      index: indices,
      from,
      size: limit,
      body: {
        query: {
          bool: {
            should: [
              // Caption full-text (highest weight)
              { match: { caption: { query, boost: 3.0 } } },
              // Slide-level captions
              { match: { 'slides.caption': { query, boost: 2.5 } } },
              // On-screen OCR text (extracted from images)
              { match: { ocrText: { query, boost: 2.0 } } },
              // Title (reels)
              { match: { title: { query, boost: 2.0 } } },
              // Topics
              { match: { topics: { query, boost: 1.5 } } },
              // Username + display name
              { match: { username: { query, boost: 1.5 } } },
              { match: { displayName: { query, boost: 1.2 } } },
              // Hashtags (lower weight — SEO strategy)
              { match: { hashtags: { query, boost: 0.5 } } },
            ],
            minimum_should_match: 1,
          },
        },
        highlight: {
          fields: { caption: {}, title: {}, ocrText: {} },
          pre_tags: ['<em>'],
          post_tags: ['</em>'],
        },
      },
    });

    return response.hits.hits.map((hit: any) => ({
      type: this.indexToType(hit._index),
      id: hit._id,
      score: hit._score ?? 0,
      data: { ...hit._source, highlights: hit.highlight },
    }));
  }

  async indexPost(post: any) {
    await this.es.index({
      index: 'ic_posts',
      id: post.id,
      body: {
        id: post.id,
        caption: post.caption,
        hashtags: post.hashtags,
        topics: post.topics,
        authorId: post.authorId,
        visibility: post.visibility,
        'slides.caption': post.slides?.map((s: any) => s.caption).filter(Boolean).join(' '),
        ocrText: '', // populated by a separate OCR job
        createdAt: post.createdAt,
        viewCount: post.viewCount ?? 0,
      },
    });
  }

  async indexReel(reel: any) {
    await this.es.index({
      index: 'ic_reels',
      id: reel.id,
      body: {
        id: reel.id,
        title: reel.title,
        caption: reel.caption,
        hashtags: reel.hashtags,
        topics: reel.topics,
        authorId: reel.authorId,
        status: reel.status,
        ocrText: '',
        createdAt: reel.createdAt,
        viewCount: reel.viewCount ?? 0,
      },
    });
  }

  async indexUser(user: any) {
    await this.es.index({
      index: 'ic_users',
      id: user.id,
      body: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        isVerified: user.isVerified,
        followerCount: user.followerCount ?? 0,
      },
    });
  }

  async getTrendingHashtags(limit = 20) {
    const hashtags = await this.prisma.hashtag.findMany({
      orderBy: { postCount: 'desc' },
      take: limit,
    });
    return hashtags;
  }

  async getSuggestedUsers(userId: string, limit = 10) {
    const following = await this.prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });
    const followingIds = following.map((f) => f.followingId);

    return this.prisma.user.findMany({
      where: { id: { notIn: [userId, ...followingIds] } },
      orderBy: [{ isVerified: 'desc' }],
      take: limit,
      select: { id: true, username: true, displayName: true, avatarUrl: true, isVerified: true },
    });
  }

  private async ensureIndices() {
    const indices = [
      { name: 'ic_posts', body: this.postMapping() },
      { name: 'ic_reels', body: this.reelMapping() },
      { name: 'ic_users', body: this.userMapping() },
    ];

    for (const { name, body } of indices) {
      const exists = await this.es.indices.exists({ index: name });
      if (!exists) {
        await this.es.indices.create({ index: name, body });
        this.logger.log(`Created Elasticsearch index: ${name}`);
      }
    }
  }

  private postMapping() {
    return {
      mappings: {
        properties: {
          caption: { type: 'text', analyzer: 'english' },
          'slides.caption': { type: 'text', analyzer: 'english' },
          ocrText: { type: 'text', analyzer: 'english' },
          hashtags: { type: 'keyword' },
          topics: { type: 'keyword' },
          visibility: { type: 'keyword' },
          createdAt: { type: 'date' },
          viewCount: { type: 'integer' },
        },
      },
    };
  }

  private reelMapping() {
    return {
      mappings: {
        properties: {
          title: { type: 'text', analyzer: 'english' },
          caption: { type: 'text', analyzer: 'english' },
          ocrText: { type: 'text', analyzer: 'english' },
          hashtags: { type: 'keyword' },
          topics: { type: 'keyword' },
          status: { type: 'keyword' },
          createdAt: { type: 'date' },
          viewCount: { type: 'integer' },
        },
      },
    };
  }

  private userMapping() {
    return {
      mappings: {
        properties: {
          username: { type: 'text', analyzer: 'standard', fields: { keyword: { type: 'keyword' } } },
          displayName: { type: 'text', analyzer: 'english' },
          bio: { type: 'text', analyzer: 'english' },
          isVerified: { type: 'boolean' },
          followerCount: { type: 'integer' },
        },
      },
    };
  }

  private indexToType(index: string): SearchResult['type'] {
    if (index === 'ic_posts') return 'post';
    if (index === 'ic_reels') return 'reel';
    if (index === 'ic_users') return 'user';
    return 'hashtag';
  }
}
