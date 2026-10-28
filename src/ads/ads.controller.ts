import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  AdsService,
  type AdModerationAction,
  type CreateAdFromAIPayload,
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

  @Roles('admin')
  @Post('ai-ingestion')
  createAdFromAI(@Body() body: CreateAdFromAIPayload) {
    return this.adsService.createAdFromAI(body);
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
