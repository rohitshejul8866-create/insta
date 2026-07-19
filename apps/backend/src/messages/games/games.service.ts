import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { GatewayService } from '../../gateway/gateway.service';

export type GameType = 'CHESS' | 'WORDLE_DUEL' | 'TRIVIA' | 'TIC_TAC_TOE';

interface TicTacToeState {
  board: (string | null)[];
  currentTurn: string;
  winner: string | null;
  isDraw: boolean;
}

@Injectable()
export class GamesService {
  constructor(
    private prisma: PrismaService,
    private gateway: GatewayService,
  ) {}

  async startGame(conversationId: string, initiatorId: string, gameType: GameType) {
    // Verify participant
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: initiatorId } },
    });
    if (!participant) throw new ForbiddenException('Not a conversation member.');

    const participants = await this.prisma.conversationParticipant.findMany({
      where: { conversationId },
      select: { userId: true },
    });

    if (participants.length !== 2 && gameType === 'TIC_TAC_TOE') {
      throw new BadRequestException('TicTacToe requires exactly 2 players.');
    }

    const initialState = this.createInitialState(gameType, initiatorId, participants.map((p) => p.userId));

    const game = await this.prisma.inChatGame.create({
      data: {
        conversationId,
        gameType,
        state: initialState,
        participants: {
          create: participants.map((p) => ({ userId: p.userId, score: 0 })),
        },
      },
    });

    // Notify all participants
    await this.gateway.emitToConversation(conversationId, 'game-started', { game });
    return game;
  }

  async makeMove(gameId: string, userId: string, move: any) {
    const game = await this.prisma.inChatGame.findUnique({
      where: { id: gameId },
      include: { participants: true },
    });
    if (!game) throw new NotFoundException('Game not found.');
    if (!game.isActive) throw new BadRequestException('Game is already over.');

    const isParticipant = game.participants.some((p) => p.userId === userId);
    if (!isParticipant) throw new ForbiddenException('Not a game participant.');

    const updatedState = this.applyMove(game.gameType as GameType, game.state as any, userId, move);

    const updated = await this.prisma.inChatGame.update({
      where: { id: gameId },
      data: {
        state: updatedState,
        isActive: !updatedState.winner && !updatedState.isDraw,
      },
    });

    // Broadcast move to conversation
    await this.gateway.emitToConversation(game.conversationId, 'game-move', {
      gameId,
      state: updatedState,
      movedBy: userId,
    });

    return updated;
  }

  private createInitialState(gameType: GameType, initiatorId: string, playerIds: string[]): object {
    switch (gameType) {
      case 'TIC_TAC_TOE':
        return {
          board: Array(9).fill(null),
          currentTurn: initiatorId,
          players: { [playerIds[0]]: 'X', [playerIds[1]]: 'O' },
          winner: null,
          isDraw: false,
        } as TicTacToeState & { players: Record<string, string> };

      case 'CHESS':
        return {
          fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          white: playerIds[0],
          black: playerIds[1],
          moves: [],
          winner: null,
          isDraw: false,
          currentTurn: playerIds[0],
        };

      case 'TRIVIA':
        return {
          currentQuestion: 0,
          scores: Object.fromEntries(playerIds.map((id) => [id, 0])),
          questions: [],
          winner: null,
          isDraw: false,
        };

      case 'WORDLE_DUEL':
        return {
          word: this.randomWord(),
          guesses: Object.fromEntries(playerIds.map((id) => [id, []])),
          winner: null,
          isDraw: false,
          maxGuesses: 6,
        };

      default:
        return {};
    }
  }

  private applyMove(gameType: GameType, state: any, userId: string, move: any): any {
    if (gameType === 'TIC_TAC_TOE') {
      return this.applyTicTacToeMove(state, userId, move);
    }
    // Chess and other games delegate to frontend engine; server stores state only
    return { ...state, lastMove: move, lastMovedBy: userId };
  }

  private applyTicTacToeMove(state: TicTacToeState & { players: Record<string, string> }, userId: string, move: { index: number }): object {
    if (state.currentTurn !== userId) throw new BadRequestException('Not your turn.');
    if (state.board[move.index] !== null) throw new BadRequestException('Cell already taken.');

    const symbol = state.players[userId];
    const newBoard = [...state.board];
    newBoard[move.index] = symbol;

    const winner = this.checkTicTacToeWinner(newBoard, symbol) ? userId : null;
    const isDraw = !winner && newBoard.every((cell) => cell !== null);
    const otherPlayer = Object.keys(state.players).find((id) => id !== userId)!;

    return {
      ...state,
      board: newBoard,
      currentTurn: winner || isDraw ? userId : otherPlayer,
      winner,
      isDraw,
    };
  }

  private checkTicTacToeWinner(board: (string | null)[], symbol: string): boolean {
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return wins.some((line) => line.every((i) => board[i] === symbol));
  }

  private randomWord(): string {
    const words = ['CRANE', 'PLANET', 'REACT', 'HOUSE', 'STORM', 'PIXEL', 'AUDIO', 'MUSIC'];
    return words[Math.floor(Math.random() * words.length)];
  }
}
