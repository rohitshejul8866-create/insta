import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class GatewayService {
  private server: Server;

  setServer(server: Server) {
    this.server = server;
  }

  async emitToConversation(conversationId: string, event: string, data: any) {
    if (this.server) {
      this.server.to(`conversation:${conversationId}`).emit(event, data);
    }
  }

  async emitToUser(userId: string, event: string, data: any) {
    if (this.server) {
      this.server.to(`user:${userId}`).emit(event, data);
    }
  }
}
