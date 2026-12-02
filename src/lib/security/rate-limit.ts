import { prisma } from "@/lib/prisma";

const WINDOW_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 5;

export async function checkLoginRateLimit(
  identifier: string
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds?: number }> {
  const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000);
  const recentFailures = await prisma.loginAttempt.count({
    where: {
      identifier: identifier.toLowerCase(),
      success: false,
      attemptedAt: { gte: windowStart },
    },
  });

  if (recentFailures >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: WINDOW_MINUTES * 60,
    };
  }
  return {
    allowed: true,
    remaining: MAX_FAILED_ATTEMPTS - recentFailures,
  };
}

export async function recordLoginAttempt(params: {
  identifier: string;
  success: boolean;
  ipAddress?: string | null;
}): Promise<void> {
  await prisma.loginAttempt.create({
    data: {
      identifier: params.identifier.toLowerCase(),
      success: params.success,
      ipAddress: params.ipAddress ?? null,
    },
  });
}
