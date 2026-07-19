import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../common/prisma/prisma.service';

const PLUS_PRICE_ID = 'price_instaclone_plus_monthly'; // set in Stripe dashboard

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);
  private readonly stripe: Stripe;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.stripe = new Stripe(config.get<string>('STRIPE_SECRET_KEY', ''), {
      apiVersion: '2024-04-10',
    });
  }

  async createCheckoutSession(userId: string, returnUrl: string): Promise<string> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');

    // Get or create Stripe customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await this.stripe.customers.create({
        email: user.email,
        metadata: { userId },
      });
      customerId = customer.id;
      await this.prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: PLUS_PRICE_ID, quantity: 1 }],
      success_url: `${returnUrl}?session_id={CHECKOUT_SESSION_ID}&success=true`,
      cancel_url: `${returnUrl}?cancelled=true`,
      metadata: { userId },
      subscription_data: {
        trial_period_days: 7,
        metadata: { userId },
      },
    });

    return session.url!;
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    const webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET', '');
    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err) {
      throw new BadRequestException(`Stripe webhook verification failed: ${err.message}`);
    }

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata.userId;
        if (userId) {
          await this.prisma.user.update({
            where: { id: userId },
            data: {
              subscriptionTier: sub.status === 'active' || sub.status === 'trialing' ? 'PLUS' : 'FREE',
              subscriptionStatus: sub.status.toUpperCase() as any,
              stripeSubId: sub.id,
            },
          });
          this.logger.log(`Subscription updated for user ${userId}: ${sub.status}`);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata.userId;
        if (userId) {
          await this.prisma.user.update({
            where: { id: userId },
            data: {
              subscriptionTier: 'FREE',
              subscriptionStatus: 'CANCELLED',
              stripeSubId: null,
            },
          });
          this.logger.log(`Subscription cancelled for user ${userId}`);
        }
        break;
      }
    }
  }

  async getSubscriptionStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { subscriptionTier: true, subscriptionStatus: true, stripeSubId: true },
    });
    return user;
  }

  async cancelSubscription(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.stripeSubId) throw new NotFoundException('No active subscription.');

    await this.stripe.subscriptions.update(user.stripeSubId, {
      cancel_at_period_end: true,
    });

    return { cancelledAtPeriodEnd: true };
  }
}
