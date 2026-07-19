import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_PLUS_KEY } from '../decorators/require-plus.decorator';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requirePlus = this.reflector.getAllAndOverride<boolean>(REQUIRE_PLUS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requirePlus) return true;

    const { user } = context.switchToHttp().getRequest();
    if (user?.subscriptionTier !== 'PLUS') {
      throw new ForbiddenException('This feature requires Insta Clone Plus subscription.');
    }
    return true;
  }
}
