import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AdsService,
  type AdModerationAction,
  type CreateAdFromAIPayload,
} from './ads.service.js';
import { AuthGuard, Roles, RolesGuard } from '../auth/index.js';

interface ModerateAdBody {
  action: AdModerationAction;
  isVerified: boolean;
}

@Controller('ads')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  // Pública: qualquer pessoa vê os anúncios ativos
  @Get()
  getActiveAds() {
    return this.adsService.getActiveAds();
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @Post('ai-ingestion')
  createAdFromAI(@Body() body: CreateAdFromAIPayload) {
    return this.adsService.createAdFromAI(body);
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator')
  @Get('moderation/pending')
  getPendingAds() {
    return this.adsService.getPendingAds();
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator')
  @Patch('moderation/:id')
  moderateAd(@Param('id') id: string, @Body() body: ModerateAdBody) {
    return this.adsService.moderateAd(id, body.action, body.isVerified);
  }
}
