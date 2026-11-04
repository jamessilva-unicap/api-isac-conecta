import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly supabase: SupabaseService) {}

  async signUp(payload: SignUpPayload) {
    if (
      typeof payload?.name !== 'string' ||
      payload.name.trim().length < 2 ||
      payload.name.trim().length > 120 ||
      typeof payload.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim()) ||
      typeof payload.password !== 'string' ||
      payload.password.length < 8
    ) {
      throw new BadRequestException('Informe nome, e-mail válido e senha com pelo menos 8 caracteres.');
    }

    const { data, error } = await this.supabase
      .createAuthClient()
      .auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: { data: { full_name: payload.name.trim() } },
      });

    if (error) {
      this.throwIfFetchFailed(error);
      throw new BadRequestException(error.message);
    }

    return data;
  }

  async login(payload: LoginPayload) {
    if (
      typeof payload?.email !== 'string' ||
      !payload.email.trim() ||
      typeof payload.password !== 'string' ||
      !payload.password
    ) {
      throw new BadRequestException('E-mail e senha são obrigatórios');
    }

    const { data, error } = await this.supabase
      .createAuthClient()
      .auth.signInWithPassword({
        email: payload.email.trim(),
        password: payload.password,
      });

    if (error) {
      this.throwIfFetchFailed(error);
    }

    if (error || !data.session) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    return data;
  }

  async refresh(refreshToken: string) {
    const { data, error } = await this.supabase
      .createAuthClient()
      .auth.refreshSession({ refresh_token: refreshToken });

    if (error) {
      this.throwIfFetchFailed(error);
    }

    if (error || !data.session) {
      throw new UnauthorizedException('Sessão expirada. Faça login novamente.');
    }

    return data;
  }

  private throwIfFetchFailed(error: { name?: string; message: string }): void {
    if (
      error.name === 'AuthRetryableFetchError' ||
      error.message.toLowerCase().includes('fetch failed')
    ) {
      throw new ServiceUnavailableException(
        'Serviço de autenticação indisponível. Verifique SUPABASE_URL e a conexão do projeto.',
      );
    }
  }
}