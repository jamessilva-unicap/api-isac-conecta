import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SupabaseService } from '../supabase/supabase.service.js';
import { ACCESS_TOKEN_COOKIE, readCookie } from './auth.cookies.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined> & { cookie?: string };
  user?: { id: string; email?: string; role: string };
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const header = request.headers.authorization;
    const authorization = Array.isArray(header) ? header[0] : header;
    const [type, bearerToken] = authorization?.split(' ') ?? [];
    const token =
      type?.toLowerCase() === 'bearer' && bearerToken
        ? bearerToken
        : readCookie(request.headers.cookie, ACCESS_TOKEN_COOKIE);

    if (!token) {
      throw new UnauthorizedException('Token não informado');
    }

    const client = this.supabase.getClient();
    const { data, error } = await client.auth.getUser(token);

    if (error || !data.user) {
      throw new UnauthorizedException('Token inválido ou expirado');
    }

    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      throw new InternalServerErrorException('Não foi possível carregar as permissões do usuário.');
    }

    request.user = {
      id: data.user.id,
      email: data.user.email,
      role: profile?.role ?? 'user',
    };

    return true;
  }
}
