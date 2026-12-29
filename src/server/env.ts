export interface Env {
  ASSETS: Fetcher;
  RATE_LIMITER?: RateLimit;
  ENVIRONMENT: 'staging' | 'production';
  SITE_URL?: string;
  EMAIL_FROM?: string;
  LEAD_EMAIL?: string;
  /** Secrets: set with `wrangler secret put <NAME> --env production`. */
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}
