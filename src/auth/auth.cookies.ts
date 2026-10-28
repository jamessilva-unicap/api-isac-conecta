import type { CookieOptions, Response } from 'express';

export const ACCESS_TOKEN_COOKIE = 'isac_access_token';
export const REFRESH_TOKEN_COOKIE = 'isac_refresh_token';

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  path: '/',
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
};

export function setAuthCookies(
  response: Response,
  accessToken: string,
  refreshToken: string,
  accessTokenLifetime: number,
) {
  response.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    ...baseCookieOptions,
    maxAge: accessTokenLifetime * 1000,
  });
  response.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...baseCookieOptions,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(response: Response) {
  response.clearCookie(ACCESS_TOKEN_COOKIE, baseCookieOptions);
  response.clearCookie(REFRESH_TOKEN_COOKIE, baseCookieOptions);
}

export function readCookie(cookieHeader: string | undefined, cookieName: string) {
  const cookie = cookieHeader
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));

  return cookie ? decodeURIComponent(cookie.slice(cookieName.length + 1)) : undefined;
}