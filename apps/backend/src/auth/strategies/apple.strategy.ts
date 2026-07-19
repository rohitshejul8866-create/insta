import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-apple';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class AppleStrategy extends PassportStrategy(Strategy, 'apple') {
  constructor(config: ConfigService, private authService: AuthService) {
    super({
      clientID: config.get<string>('APPLE_CLIENT_ID') ?? 'com.instaclone.app',
      teamID: config.get<string>('APPLE_TEAM_ID') ?? 'TEAM_ID',
      keyID: config.get<string>('APPLE_KEY_ID') ?? 'KEY_ID',
      privateKeyLocation: config.get<string>('APPLE_PRIVATE_KEY_PATH') ?? './apple-key.p8',
      callbackURL: `${config.get('app.frontendUrl')}/auth/apple/callback`,
      passReqToCallback: false,
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    idToken: any,
    profile: any,
    done: (err: any, user?: any) => void,
  ) {
    const tokens = await this.authService.validateOAuthUser(
      'apple',
      idToken.sub,
      idToken.email ?? `${idToken.sub}@privaterelay.appleid.com`,
      profile?.name?.firstName ?? 'Apple User',
    );
    done(null, tokens);
  }
}
