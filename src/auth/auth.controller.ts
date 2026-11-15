import {
  Body,
  Controller,
  Post,
  Get,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  REFRESH_TOKEN_COOKIE,
  clearAuthCookies,
  readCookie,
  setAuthCookies,
} from './auth.cookies.js';
import { AuthService, type LoginPayload, type SignUpPayload } from './auth.service.js';
import type { AuthenticatedRequest } from './auth.guard.js';
import { Public } from './public.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  getCurrentUser(@Req() request: AuthenticatedRequest) {
    return request.user;
  }

  @Public()
  @Post('logout')
  logout(
    @Res({ passthrough: true }) response: Response,
  ) {
    clearAuthCookies(response);
    return { authenticated: false };
  }

  @Public()
  @Post('signup')
  async signUp(
    @Body() body: SignUpPayload,
    @Res({ passthrough: true }) response: Response,
  ) {
    const data = await this.authService.signUp(body);
    const session = data.session;

    if (session) {
      this.applySession(response, session);
    }

    return {
      authenticated: Boolean(session),
      expiresAt: session?.expires_at ?? null,
      requiresEmailConfirmation: !session,
      confirmationEmailRequested: Boolean(
        !session && data.user?.identities && data.user.identities.length > 0,
      ),
      user: data.user,
    };
  }

  @Public()
  @Post('login')
  async login(
    @Body() body: LoginPayload,
    @Res({ passthrough: true }) response: Response,
  ) {
    const data = await this.authService.login(body);
    const session = data.session;

    this.applySession(response, session);

    return {
      authenticated: true,
      expiresAt: session.expires_at,
      user: data.user,
    };
  }

  @Public()
  @Post('refresh')
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken = readCookie(
      request.headers.cookie,
      REFRESH_TOKEN_COOKIE,
    );

    if (!refreshToken) {
      return { authenticated: false, expiresAt: null };
    }

    try {
      const data = await this.authService.refresh(refreshToken);
      const session = data.session;
      if (!session) {
        throw new UnauthorizedException('Sessão expirada. Faça login novamente.');
      }

      this.applySession(response, session);

      return {
        authenticated: true,
        expiresAt: session.expires_at,
      };
    } catch (error) {
      clearAuthCookies(response);
      throw error;
    }
  }

  private applySession(
    response: Response,
    session: {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    },
  ) {
    setAuthCookies(
      response,
      session.access_token,
      session.refresh_token,
      session.expires_in,
    );
  }
}