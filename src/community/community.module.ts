import { Module } from '@nestjs/common';
import { SupabaseModule } from '../supabase/supabase.module.js';
import { CommunityController } from './community.controller.js';
import { CommunityService } from './community.service.js';

@Module({
  imports: [SupabaseModule],
  controllers: [CommunityController],
  providers: [CommunityService],
})
export class CommunityModule {}
