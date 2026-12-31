export interface Env {
  ASSETS: Fetcher;
  RATE_LIMITER?: RateLimit;
  /** Set only for staging and local runs. Without it, the Worker runs as production. */
  ENVIRONMENT?: 'staging';
  SITE_URL?: string;
  /** Secrets: set with `wrangler secret put <NAME> --env production`. */
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}
