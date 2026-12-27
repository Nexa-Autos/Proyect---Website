/** Comprobación contra robots. Se activa con TURNSTILE_ENABLED cuando la web envíe el token. */
export interface Captcha {
  verify(token: string | undefined, ip: string): Promise<boolean>;
}

export const noCaptcha: Captcha = { verify: async () => true };

export class TurnstileCaptcha implements Captcha {
  constructor(
    private readonly secret: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async verify(token: string | undefined, ip: string): Promise<boolean> {
    if (!token) return false;
    const response = await this.fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: this.secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    return ((await response.json()) as { success?: boolean }).success === true;
  }
}
