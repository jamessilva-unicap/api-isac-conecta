import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AdsModule } from './ads/ads.module.js';
import { ImpactModule } from './impact/impact.module.js';
import { SupabaseModule } from './supabase/supabase.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SupabaseModule,
    AdsModule,
    ImpactModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
