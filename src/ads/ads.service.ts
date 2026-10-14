import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';

export interface CreateAdFromAIPayload {
  title: string;
  category_id: string;
  price: number;
  contact_phone: string;
  location: string;
  raw_message_id: string;
}

export type AdModerationAction = 'approve' | 'reject';

@Injectable()
export class AdsService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getActiveAds() {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .select(
        'id, title, description, price, contact_phone, location, is_highlighted, categories(name)',
      )
      .eq('status', 'active')
      .order('is_highlighted', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return data;
  }

  async createAdFromAI(payload: CreateAdFromAIPayload) {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .insert({
        title: payload.title,
        category_id: payload.category_id,
        price: payload.price,
        contact_phone: payload.contact_phone,
        location: payload.location,
        raw_message_id: payload.raw_message_id,
      })
      .select();

    if (error) {
      throw error;
    }

    return data;
  }

  async getPendingAds() {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) {
      throw error;
    }

    return data;
  }

  async moderateAd(
    adId: string,
    action: AdModerationAction,
    isVerified: boolean,
  ) {
    const updates =
      action === 'approve'
        ? { status: 'active', is_verified: isVerified }
        : { status: 'rejected' };

    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .update(updates)
      .eq('id', adId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }
}
