import { cookies } from "next/headers";
import type { UiLocale } from "./taxonomy";

export async function getServerUiLocale(): Promise<UiLocale> {
  try {
    const jar = await cookies();
    const val = jar.get("hka_lang")?.value;
    return val === "en" ? "en" : "hi";
  } catch {
    return "hi";
  }
}
