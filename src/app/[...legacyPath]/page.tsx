import { notFound, permanentRedirect, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LegacyRedirectCatchAll({
  params,
}: {
  params: Promise<{ legacyPath: string[] }>;
}) {
  const { legacyPath } = await params;
  const fromPath = "/" + legacyPath.join("/");

  const rule = await prisma.seoRedirect.findFirst({
    where: { fromPath, isActive: true },
  });

  if (!rule) {
    notFound();
  }

  await prisma.seoRedirect.update({
    where: { id: rule.id },
    data: { hitCount: { increment: 1 } },
  });

  if (rule.statusCode === 301) {
    permanentRedirect(rule.toPath);
  }
  redirect(rule.toPath);
}
