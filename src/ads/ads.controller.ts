import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Delete,
  Req,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import {
  AdsService,
  type AdModerationAction,
  type CreateAdFromAIPayload,
  type AdPayload,
  type RawMessagePayload,
} from './ads.service.js';
import { Public, Roles } from '../auth/index.js';

interface ModerateAdBody {
  action: AdModerationAction;
  isVerified: boolean;
}

@Controller('ads')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  // Pública: qualquer pessoa vê os anúncios ativos
  @Public()
  @Get()
  getActiveAds() {
    return this.adsService.getActiveAds();
  }

  @Post('raw-messages')
  submitRawMessage(
    @Req() request: AuthenticatedRequest,
    @Body() body: RawMessagePayload,
  ) {
    return this.adsService.submitRawMessage(request.user!.id, body);
  }

  @Roles('admin')
  @Post('ai-ingestion')
  createAdFromAI(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateAdFromAIPayload,
  ) {
    return this.adsService.createAdFromAI(request.user!.id, body);
  }

  @Get('my-ads')
  getUserAds(@Req() request: AuthenticatedRequest) {
    return this.adsService.getUserAds(request.user!.id);
  }

  @Post()
  createAd(
    @Req() request: AuthenticatedRequest,
    @Body() body: AdPayload,
  ) {
    return this.adsService.createAd(request.user!.id, body);
  }

  @Patch(':id')
  updateAd(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: AdPayload,
  ) {
    return this.adsService.updateAd(request.user!.id, id, body);
  }

  @Delete(':id')
  deleteAd(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.adsService.deleteAd(request.user!.id, id);
  }

  @Roles('admin', 'moderator')
  @Get('moderation/pending')
  getPendingAds() {
    return this.adsService.getPendingAds();
  }

  @Roles('admin', 'moderator')
  @Patch('moderation/:id')
  moderateAd(@Param('id') id: string, @Body() body: ModerateAdBody) {
    return this.adsService.moderateAd(id, body.action, body.isVerified);
  }
}
