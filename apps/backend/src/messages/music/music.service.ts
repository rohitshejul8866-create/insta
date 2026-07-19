import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { GatewayService } from '../../gateway/gateway.service';
import axios from 'axios';

@Injectable()
export class MusicService {
  constructor(
    private prisma: PrismaService,
    private gateway: GatewayService,
  ) {}

  /**
   * Share a music track in a conversation with inline audio preview.
   * Supports Spotify & Apple Music deep links.
   */
  async shareTrack(
    conversationId: string,
    senderId: string,
    track: {
      trackTitle: string;
      artistName: string;
      albumArtUrl?: string;
      previewUrl: string;
      spotifyUrl?: string;
      appleMusicUrl?: string;
    },
  ) {
    const share = await this.prisma.musicShare.create({
      data: {
        conversationId,
        senderId,
        ...track,
      },
    });

    // Emit to conversation for inline playback
    await this.gateway.emitToConversation(conversationId, 'music-shared', { share, senderId });
    return share;
  }

  /**
   * Search for music tracks via Spotify API (client credentials flow).
   */
  async searchTracks(query: string, accessToken: string) {
    const response = await axios.get('https://api.spotify.com/v1/search', {
      headers: { Authorization: `Bearer ${accessToken}` },
      params: { q: query, type: 'track', limit: 10, market: 'US' },
    });

    return response.data.tracks.items.map((item: any) => ({
      trackTitle: item.name,
      artistName: item.artists.map((a: any) => a.name).join(', '),
      albumArtUrl: item.album.images[0]?.url,
      previewUrl: item.preview_url,
      spotifyUrl: item.external_urls.spotify,
      duration: item.duration_ms,
    }));
  }

  async getConversationMusic(conversationId: string) {
    return this.prisma.musicShare.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
