export interface EnvGuardResult {
  ok: boolean;
  warnings: string[];
  errors: string[];
}

/**
 * Validates environment configuration against production safety guardrails.
 * Prevents local development defaults, weak secrets, or plaintext HTTP cookies
 * from being deployed accidentally into a production environment.
 */
export function validateProductionConfig(env: Record<string, string | undefined>): EnvGuardResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const isProdDeploy = env.DEPLOY_ENV === "production" || env.VERCEL_ENV === "production";
  const secret = env.AUTH_SESSION_SECRET || "";
  const dbUrl = env.DATABASE_URL || "";
  const siteUrl = env.NEXT_PUBLIC_SITE_URL || "";

  if (!secret || secret.length < 16) {
    errors.push("AUTH_SESSION_SECRET must be at least 16 characters.");
  }

  if (isProdDeploy) {
    if (secret.length < 32 || secret.includes("replace-with") || secret.includes("local-dev")) {
      errors.push("Production AUTH_SESSION_SECRET must be a unique >=32-char secret, not a placeholder.");
    }
    if (!dbUrl || /localhost|127\.0\.0\.1/i.test(dbUrl)) {
      errors.push("Production DATABASE_URL must not point to localhost or 127.0.0.1.");
    }
    if (!siteUrl.startsWith("https://")) {
      errors.push("Production NEXT_PUBLIC_SITE_URL must start with https:// so Secure session cookies stay active.");
    }
    if (env.DEV_SUPER_ADMIN_PASSWORD) {
      errors.push("DEV_SUPER_ADMIN_PASSWORD must not be set in production environments.");
    }
    if (env.ALLOW_DEV_SEED === "true") {
      errors.push("ALLOW_DEV_SEED=true is forbidden in production deployments.");
    }
  } else {
    if (secret.includes("replace-with")) {
      warnings.push("Replace placeholder AUTH_SESSION_SECRET before deploying beyond local preview.");
    }
    if (env.DEV_SUPER_ADMIN_PASSWORD) {
      warnings.push("DEV_SUPER_ADMIN_PASSWORD is active for local development only.");
    }
  }

  return {
    ok: errors.length === 0,
    warnings,
    errors,
  };
}
