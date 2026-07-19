import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

export interface JwtPayload {
  sub: string;
  username: string;
  tier: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private redis: RedisService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    // Check uniqueness
    const exists = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email }, { username: dto.username }] },
    });
    if (exists) {
      throw new ConflictException('Email or username already taken.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        username: dto.username,
        displayName: dto.displayName ?? dto.username,
        passwordHash,
        phone: dto.phone,
      },
    });

    this.logger.log(`New user registered: ${user.username}`);
    return this.generateTokens(user.id, user.username, user.subscriptionTier);
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.identifier }, { username: dto.identifier }],
      },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials.');
    }
    if (user.isDeactivated) {
      throw new UnauthorizedException('Account is deactivated.');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials.');

    return this.generateTokens(user.id, user.username, user.subscriptionTier);
  }

  async refreshTokens(userId: string, refreshToken: string): Promise<AuthTokens> {
    const stored = await this.redis.getRefreshToken(userId);
    if (!stored || stored !== refreshToken) {
      throw new UnauthorizedException('Refresh token invalid or expired.');
    }

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return this.generateTokens(user.id, user.username, user.subscriptionTier);
  }

  async logout(userId: string): Promise<void> {
    await this.redis.deleteRefreshToken(userId);
  }

  async validateOAuthUser(
    provider: string,
    providerId: string,
    email: string,
    displayName: string,
    avatarUrl?: string,
  ): Promise<AuthTokens> {
    let oauthAccount = await this.prisma.oAuthAccount.findUnique({
      where: { provider_providerId: { provider, providerId } },
      include: { user: true },
    });

    if (oauthAccount) {
      return this.generateTokens(
        oauthAccount.user.id,
        oauthAccount.user.username,
        oauthAccount.user.subscriptionTier,
      );
    }

    // Create new user from OAuth
    const username = await this.generateUniqueUsername(email);
    const user = await this.prisma.user.create({
      data: {
        email,
        username,
        displayName,
        avatarUrl,
        oauthAccounts: {
          create: { provider, providerId },
        },
      },
    });

    return this.generateTokens(user.id, user.username, user.subscriptionTier);
  }

  // ── Private helpers ──────────────────────────────────────

  private async generateTokens(
    userId: string,
    username: string,
    tier: string,
  ): Promise<AuthTokens> {
    const payload: JwtPayload = { sub: userId, username, tier };

    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('app.jwtSecret'),
      expiresIn: this.config.get<string>('app.jwtExpiresIn'),
    });

    const refreshToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('app.refreshSecret'),
      expiresIn: this.config.get<string>('app.refreshExpiresIn'),
    });

    // Store refresh token in Redis (30 days)
    await this.redis.setRefreshToken(userId, refreshToken, 2592000);

    return { accessToken, refreshToken };
  }

  private async generateUniqueUsername(email: string): Promise<string> {
    const base = email.split('@')[0].replace(/[^a-z0-9_]/gi, '').toLowerCase();
    let username = base;
    let i = 1;
    while (await this.prisma.user.findUnique({ where: { username } })) {
      username = `${base}${i++}`;
    }
    return username;
  }
}
