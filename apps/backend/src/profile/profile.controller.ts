import {
  Controller, Get, Patch, Post, Delete, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFile,
  DefaultValuePipe, ParseIntPipe, HttpCode, HttpStatus, Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePlus } from '../common/decorators/require-plus.decorator';
import { SubscriptionGuard } from '../common/guards/subscription.guard';
import { ProfileService } from './profile.service';
import { SubscriptionService } from './subscription.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Request } from 'express';

class ReorderGridDto {
  @IsArray()
  @IsString({ each: true })
  orderedPostIds: string[];
}

@ApiTags('Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(
    private profileService: ProfileService,
    private subscriptionService: SubscriptionService,
  ) {}

  @Get(':username')
  @ApiOperation({ summary: 'Get public profile by username' })
  async getProfile(@Param('username') username: string, @CurrentUser() user: any) {
    return this.profileService.getProfile(username, user?.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update own profile' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('avatar'))
  async updateProfile(
    @CurrentUser() user: any,
    @Body() dto: UpdateProfileDto,
    @UploadedFile() avatar?: Express.Multer.File,
  ) {
    return this.profileService.updateProfile(user.id, dto, avatar);
  }

  @Post(':userId/follow')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Follow a user' })
  async follow(@Param('userId') userId: string, @CurrentUser() user: any) {
    return this.profileService.followUser(user.id, userId);
  }

  @Delete(':userId/follow')
  @ApiOperation({ summary: 'Unfollow a user' })
  async unfollow(@Param('userId') userId: string, @CurrentUser() user: any) {
    return this.profileService.unfollowUser(user.id, userId);
  }

  @Get('me/grid')
  @ApiOperation({ summary: "Get own profile grid with custom order" })
  async getGrid(@CurrentUser() user: any) {
    return this.profileService.getGridOrder(user.id);
  }

  @Patch('me/grid/reorder')
  @ApiOperation({ summary: 'Drag-and-drop reorder profile grid posts' })
  async reorderGrid(@CurrentUser() user: any, @Body() dto: ReorderGridDto) {
    return this.profileService.reorderGrid(user.id, dto.orderedPostIds);
  }

  @Get(':userId/followers')
  async getFollowers(
    @Param('userId') userId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number,
  ) {
    return this.profileService.getFollowers(userId, page, limit);
  }

  @Get(':userId/following')
  async getFollowing(
    @Param('userId') userId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number,
  ) {
    return this.profileService.getFollowing(userId, page, limit);
  }

  // ── Insta Clone Plus ──────────────────────────────────────

  @Post('subscription/checkout')
  @ApiOperation({ summary: 'Create Stripe checkout session for Insta Clone Plus' })
  async createCheckout(@CurrentUser() user: any, @Body('returnUrl') returnUrl: string) {
    const url = await this.subscriptionService.createCheckoutSession(user.id, returnUrl);
    return { url };
  }

  @Get('subscription/status')
  @ApiOperation({ summary: 'Get current subscription status' })
  async getSubscription(@CurrentUser() user: any) {
    return this.subscriptionService.getSubscriptionStatus(user.id);
  }

  @Delete('subscription')
  @ApiOperation({ summary: 'Cancel Insta Clone Plus at period end' })
  async cancelSubscription(@CurrentUser() user: any) {
    return this.subscriptionService.cancelSubscription(user.id);
  }

  @Post('subscription/webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stripe webhook endpoint (raw body required)' })
  async stripeWebhook(@Req() req: Request) {
    const sig = req.headers['stripe-signature'] as string;
    await this.subscriptionService.handleWebhook(req.body as Buffer, sig);
    return { received: true };
  }

  // ── Plus-only: Advanced Analytics ────────────────────────

  @Get('me/analytics')
  @RequirePlus()
  @UseGuards(SubscriptionGuard)
  @ApiOperation({ summary: '[Plus only] Get advanced creator analytics' })
  async getAnalytics(@CurrentUser() user: any) {
    // Delegated to AnalyticsModule
    return { message: 'Analytics endpoint — see /analytics/me', userId: user.id };
  }
}
