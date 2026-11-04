import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';

export interface AdPayload {
  title: string;
  description?: string | null;
  category_id: string;
  price?: number | null;
  contact_phone?: string | null;
  location?: string | null;
}

export interface CreateAdFromAIPayload extends AdPayload {
  raw_message_id: string;
}

export interface RawMessagePayload {
  content: string;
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
        'id, title, description, price, contact_phone, location, category_id, is_highlighted, status, created_at, categories(name)',
      )
      .eq('status', 'active')
      .order('is_highlighted', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) this.throwDatabaseError(error);

    return data;
  }

  async getUserAds(userId: string) {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .select('*, categories(name)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) this.throwDatabaseError(error);

    return data;
  }

  async createAd(userId: string, payload: AdPayload) {
    this.validateAd(payload);
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .insert({
        ...this.normalizeAd(payload),
        user_id: userId,
        status: 'pending',
        is_verified: false,
      })
      .select('*, categories(name)')
      .single();

    if (error) this.throwDatabaseError(error);

    return data;
  }

  async updateAd(userId: string, adId: string, payload: AdPayload) {
    this.validateAd(payload);
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .update({
        ...this.normalizeAd(payload),
        status: 'pending',
        is_verified: false,
      })
      .eq('id', adId)
      .eq('user_id', userId)
      .select('*, categories(name)')
      .maybeSingle();

    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Anúncio não encontrado.');

    return data;
  }

  async deleteAd(userId: string, adId: string) {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .delete()
      .eq('id', adId)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle();

    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Anúncio não encontrado.');

    return { success: true };
  }

  async getPendingAds() {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .select('*, categories(name), profiles(name, phone)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) this.throwDatabaseError(error);

    return data;
  }

  async moderateAd(
    adId: string,
    action: AdModerationAction,
    isVerified: boolean,
  ) {
    if (!['approve', 'reject'].includes(action) || typeof isVerified !== 'boolean') {
      throw new BadRequestException('A ação de moderação é inválida.');
    }
    const updates =
      action === 'approve'
        ? { status: 'active', is_verified: isVerified }
        : { status: 'rejected' };

    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .update(updates)
      .eq('id', adId)
      .eq('status', 'pending')
      .select('*, categories(name)')
      .maybeSingle();

    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Anúncio pendente não encontrado.');

    return data;
  }

  async createAdFromAI(userId: string, payload: CreateAdFromAIPayload) {
    if (typeof payload?.raw_message_id !== 'string' || !payload.raw_message_id.trim()) {
      throw new BadRequestException('A mensagem de origem é obrigatória.');
    }
    this.validateAd(payload);
    const { data, error } = await this.supabaseService
      .getClient()
      .from('ads')
      .insert({
        ...this.normalizeAd(payload),
        user_id: userId,
        raw_message_id: payload.raw_message_id,
        status: 'pending',
        is_verified: false,
      })
      .select()
      .single();
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async submitRawMessage(userId: string, payload: RawMessagePayload) {
    if (typeof payload?.content !== 'string' || !payload.content.trim()) {
      throw new BadRequestException('Informe a mensagem do anúncio.');
    }
    if (payload.content.trim().length > 5000) {
      throw new BadRequestException('A mensagem deve ter no máximo 5000 caracteres.');
    }

    const { data, error } = await this.supabaseService
      .getClient()
      .from('raw_messages')
      .insert({ user_id: userId, content: payload.content.trim() })
      .select('id, user_id, content, status, created_at')
      .single();

    if (error) this.throwDatabaseError(error);
    return data;
  }

  private validateAd(payload: AdPayload) {
    if (typeof payload?.title !== 'string' || payload.title.trim().length < 1 || payload.title.trim().length > 120) {
      throw new BadRequestException('O título deve ter entre 1 e 120 caracteres.');
    }
    if (typeof payload.category_id !== 'string' || !payload.category_id.trim()) {
      throw new BadRequestException('Selecione uma categoria válida.');
    }
    if (payload.description != null && (typeof payload.description !== 'string' || payload.description.length > 2000)) {
      throw new BadRequestException('A descrição deve ter no máximo 2000 caracteres.');
    }
    if (payload.price != null && (typeof payload.price !== 'number' || !Number.isFinite(payload.price) || payload.price < 0)) {
      throw new BadRequestException('Informe um preço válido, maior ou igual a zero.');
    }
    if (payload.contact_phone != null && (typeof payload.contact_phone !== 'string' || payload.contact_phone.length > 30)) {
      throw new BadRequestException('O telefone deve ter no máximo 30 caracteres.');
    }
    if (payload.location != null && (typeof payload.location !== 'string' || payload.location.length > 160)) {
      throw new BadRequestException('A localização deve ter no máximo 160 caracteres.');
    }
  }

  private normalizeAd(payload: AdPayload) {
    return {
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      category_id: payload.category_id.trim(),
      price: payload.price ?? null,
      contact_phone: payload.contact_phone?.trim() || null,
      location: payload.location?.trim() || null,
    };
  }

  private throwDatabaseError(error: { message: string; code?: string }): never {
    if (error.code === 'PGRST116') throw new NotFoundException('Registro não encontrado.');
    throw new InternalServerErrorException(`Erro ao acessar o banco de dados: ${error.message}`);
  }
}
