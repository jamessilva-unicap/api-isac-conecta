import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';

export interface ProfilePayload {
  name: string;
  phone?: string | null;
  bio?: string | null;
}

export interface AdminProfilePayload extends ProfilePayload {
  role: 'member' | 'moderator' | 'admin';
}

export interface ShopPayload {
  name: string;
  description?: string | null;
  category_id?: string | null;
  phone?: string | null;
  address?: string | null;
}

export interface CreateReportPayload {
  ad_id: string;
  reason: 'spam' | 'fraud' | 'inappropriate' | 'expired';
  description?: string | null;
}

export type ReportStatus = 'pending' | 'reviewed' | 'dismissed';

@Injectable()
export class CommunityService {
  constructor(private readonly supabase: SupabaseService) {}

  async getCategories() {
    const { data, error } = await this.supabase
      .getClient()
      .from('categories')
      .select('id, name, slug')
      .order('name');
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async createCategory(payload: { name: string }) {
    const category = this.normalizeCategory(payload);
    const { data, error } = await this.supabase
      .getClient()
      .from('categories')
      .insert(category)
      .select('id, name, slug')
      .single();
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async updateCategory(id: string, payload: { name: string }) {
    const category = this.normalizeCategory(payload);
    const { data, error } = await this.supabase
      .getClient()
      .from('categories')
      .update(category)
      .eq('id', id)
      .select('id, name, slug')
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Categoria não encontrada.');
    return data;
  }

  async deleteCategory(id: string) {
    const { data, error } = await this.supabase
      .getClient()
      .from('categories')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Categoria não encontrada.');
    return { success: true };
  }

  async getProfile(userId: string) {
    const { data, error } = await this.supabase
      .getClient()
      .from('profiles')
      .select('id, name, email, phone, avatar_url, bio, role, created_at')
      .eq('id', userId)
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Perfil não encontrado.');
    return data;
  }

  async getUserProfiles() {
    const { data, error } = await this.supabase
      .getClient()
      .from('profiles')
      .select('id, name, email, phone, avatar_url, bio, role, created_at')
      .order('created_at', { ascending: false });
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async updateManagedProfile(userId: string, actorId: string, payload: AdminProfilePayload) {
    this.validateProfilePayload(payload);
    if (!['member', 'moderator', 'admin'].includes(payload.role)) {
      throw new BadRequestException('Selecione um papel válido para o usuário.');
    }
    if (userId === actorId && payload.role !== 'admin') {
      throw new ForbiddenException('Você não pode remover seu próprio acesso de administrador.');
    }

    const { data, error } = await this.supabase
      .getClient()
      .from('profiles')
      .update({
        name: payload.name.trim(),
        phone: payload.phone?.trim() || null,
        bio: payload.bio?.trim() || null,
        role: payload.role,
      })
      .eq('id', userId)
      .select('id, name, email, phone, avatar_url, bio, role, created_at')
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Perfil não encontrado.');
    return data;
  }

  async updateProfile(userId: string, email: string | undefined, payload: ProfilePayload) {
    this.validateProfilePayload(payload);

    const { data, error } = await this.supabase
      .getClient()
      .from('profiles')
      .update({
        email: email ?? '',
        name: payload.name.trim(),
        phone: payload.phone?.trim() || null,
        bio: payload.bio?.trim() || null,
      })
      .eq('id', userId)
      .select('id, name, email, phone, avatar_url, bio, role, created_at')
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Perfil não encontrado.');
    return data;
  }

  private validateProfilePayload(payload: ProfilePayload) {
    if (typeof payload?.name !== 'string' || payload.name.trim().length < 2 || payload.name.trim().length > 120) {
      throw new BadRequestException('O nome deve ter entre 2 e 120 caracteres.');
    }
    if (payload.phone != null && (typeof payload.phone !== 'string' || payload.phone.length > 30)) {
      throw new BadRequestException('O telefone deve ter no máximo 30 caracteres.');
    }
    if (payload.bio != null && (typeof payload.bio !== 'string' || payload.bio.length > 500)) {
      throw new BadRequestException('A biografia deve ter no máximo 500 caracteres.');
    }
  }

  async getShop(userId: string) {
    const { data, error } = await this.supabase
      .getClient()
      .from('shops')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async upsertShop(userId: string, payload: ShopPayload) {
    if (typeof payload?.name !== 'string' || payload.name.trim().length < 2 || payload.name.trim().length > 120) {
      throw new BadRequestException('O nome do comércio deve ter entre 2 e 120 caracteres.');
    }
    if (payload.description != null && (typeof payload.description !== 'string' || payload.description.length > 2000)) {
      throw new BadRequestException('A descrição deve ter no máximo 2000 caracteres.');
    }
    if (payload.phone != null && (typeof payload.phone !== 'string' || payload.phone.length > 30)) {
      throw new BadRequestException('O telefone deve ter no máximo 30 caracteres.');
    }
    if (payload.address != null && (typeof payload.address !== 'string' || payload.address.length > 200)) {
      throw new BadRequestException('O endereço deve ter no máximo 200 caracteres.');
    }
    if (payload.category_id != null && typeof payload.category_id !== 'string') {
      throw new BadRequestException('A categoria informada é inválida.');
    }

    const { data, error } = await this.supabase
      .getClient()
      .from('shops')
      .upsert(
        {
          user_id: userId,
          name: payload.name.trim(),
          description: payload.description?.trim() || null,
          category_id: payload.category_id || null,
          phone: payload.phone?.trim() || null,
          address: payload.address?.trim() || null,
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .single();
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async deleteShop(userId: string) {
    const { data, error } = await this.supabase
      .getClient()
      .from('shops')
      .delete()
      .eq('user_id', userId)
      .select('id')
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Comércio não encontrado.');
    return { success: true };
  }

  async createReport(userId: string, payload: CreateReportPayload) {
    if (typeof payload?.ad_id !== 'string' || !payload.ad_id.trim()) {
      throw new BadRequestException('O anúncio da denúncia é obrigatório.');
    }
    if (!['spam', 'fraud', 'inappropriate', 'expired'].includes(payload.reason)) {
      throw new BadRequestException('Selecione um motivo válido para a denúncia.');
    }
    if (payload.description != null && (typeof payload.description !== 'string' || payload.description.length > 140)) {
      throw new BadRequestException('Os detalhes devem ter no máximo 140 caracteres.');
    }

    const { data: ad, error: adError } = await this.supabase
      .getClient()
      .from('ads')
      .select('id')
      .eq('id', payload.ad_id)
      .eq('status', 'active')
      .maybeSingle();
    if (adError) this.throwDatabaseError(adError);
    if (!ad) throw new NotFoundException('Anúncio ativo não encontrado.');

    const { data, error } = await this.supabase
      .getClient()
      .from('reports')
      .insert({
        ad_id: payload.ad_id,
        reporter_id: userId,
        reason: payload.reason,
        description: payload.description?.trim() || null,
      })
      .select('*')
      .single();
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async getReports() {
    const { data, error } = await this.supabase
      .getClient()
      .from('reports')
      .select('*, ads(title), profiles(name)')
      .order('created_at', { ascending: false });
    if (error) this.throwDatabaseError(error);
    return data;
  }

  async updateReportStatus(id: string, status: ReportStatus) {
    if (!['pending', 'reviewed', 'dismissed'].includes(status)) {
      throw new BadRequestException('O status da denúncia é inválido.');
    }
    const { data, error } = await this.supabase
      .getClient()
      .from('reports')
      .update({ status })
      .eq('id', id)
      .select('*, ads(title), profiles(name)')
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Denúncia não encontrada.');
    return data;
  }

  async deleteReport(id: string) {
    const { data, error } = await this.supabase
      .getClient()
      .from('reports')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) this.throwDatabaseError(error);
    if (!data) throw new NotFoundException('Denúncia não encontrada.');
    return { success: true };
  }

  private normalizeCategory(payload: { name: string }) {
    if (typeof payload?.name !== 'string' || payload.name.trim().length < 2 || payload.name.trim().length > 80) {
      throw new BadRequestException('O nome da categoria deve ter entre 2 e 80 caracteres.');
    }
    const name = payload.name.trim();
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!slug) throw new BadRequestException('O nome da categoria deve conter letras ou números.');
    return { name, slug };
  }

  private throwDatabaseError(error: { message: string; code?: string }): never {
    if (error.code === 'PGRST116') throw new NotFoundException('Registro não encontrado.');
    throw new InternalServerErrorException(`Erro ao acessar o banco de dados: ${error.message}`);
  }
}
