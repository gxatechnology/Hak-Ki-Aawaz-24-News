import { prisma } from "../src/lib/prisma";
import { runPhase1Import } from "../src/lib/services/import-phase1";

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const sampleArg = args.find((a) => a.startsWith("--sample="));
  const sampleLimit = sampleArg ? Number(sampleArg.split("=")[1]) : undefined;

  const report = await runPhase1Import({
    mode: dryRun ? "DRY_RUN" : "EXECUTE",
    sampleLimit: Number.isFinite(sampleLimit) ? sampleLimit : undefined,
  });

  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error("[import-phase1] Fatal error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
