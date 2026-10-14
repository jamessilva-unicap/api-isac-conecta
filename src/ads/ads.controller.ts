import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import {
  AdsService,
  type AdModerationAction,
  type CreateAdFromAIPayload,
} from './ads.service.js';

interface ModerateAdBody {
  action: AdModerationAction;
  isVerified: boolean;
}

@Controller('ads')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  @Get()
  getActiveAds() {
    return this.adsService.getActiveAds();
  }

  @Post('ai-ingestion')
  createAdFromAI(@Body() body: CreateAdFromAIPayload) {
    return this.adsService.createAdFromAI(body);
  }

  @Get('moderation/pending')
  getPendingAds() {
    return this.adsService.getPendingAds();
  }

  @Patch('moderation/:id')
  moderateAd(@Param('id') id: string, @Body() body: ModerateAdBody) {
    return this.adsService.moderateAd(id, body.action, body.isVerified);
  }
}
