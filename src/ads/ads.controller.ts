import { Body, Controller, Get, Post } from '@nestjs/common';
import { AdsService, type CreateAdFromAIPayload } from './ads.service.js';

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
}
