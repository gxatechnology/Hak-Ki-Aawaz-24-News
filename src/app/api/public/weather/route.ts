import { NextResponse } from "next/server";

interface WeatherCache {
  fetchedAt: number;
  payload: {
    ok: boolean;
    city: string;
    tempC?: number;
    aqi?: number;
    conditionHi?: string;
    conditionEn?: string;
  };
}

let cachedWeather: WeatherCache | null = null;
const CACHE_TTL_MS = 30 * 60 * 1000;

function describeWmoCode(code: number): { hi: string; en: string } {
  if (code === 0) return { hi: "साफ़ मौसम", en: "Clear" };
  if (code <= 3) return { hi: "आंशिक बादल", en: "Partly Cloudy" };
  if (code === 45 || code === 48) return { hi: "कोहरा / धुंध", en: "Fog / Mist" };
  if (code >= 51 && code <= 67) return { hi: "बारिश", en: "Rain" };
  if (code >= 80) return { hi: "गरज / बौछार", en: "Showers" };
  return { hi: "सामान्य", en: "Fair" };
}

export async function GET() {
  if (cachedWeather && Date.now() - cachedWeather.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json(cachedWeather.payload);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);

    const [weatherRes, aqiRes] = await Promise.all([
      fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.2090&current=temperature_2m,weather_code&timezone=Asia%2FKolkata",
        { signal: controller.signal, cache: "no-store" }
      ),
      fetch(
        "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.6139&longitude=77.2090&current=european_aqi&timezone=Asia%2FKolkata",
        { signal: controller.signal, cache: "no-store" }
      ).catch(() => null),
    ]);
    clearTimeout(timer);

    if (!weatherRes.ok) {
      return NextResponse.json({ ok: false, city: "Delhi NCR" });
    }

    const wJson = (await weatherRes.json()) as {
      current?: { temperature_2m?: number; weather_code?: number };
    };
    const temp = wJson.current?.temperature_2m;
    const code = wJson.current?.weather_code ?? 0;
    const desc = describeWmoCode(code);

    let aqi: number | undefined;
    if (aqiRes && aqiRes.ok) {
      const aJson = (await aqiRes.json()) as {
        current?: { european_aqi?: number };
      };
      if (typeof aJson.current?.european_aqi === "number") {
        aqi = Math.round(aJson.current.european_aqi);
      }
    }

    const payload = {
      ok: typeof temp === "number",
      city: "Delhi NCR",
      tempC: typeof temp === "number" ? Math.round(temp) : undefined,
      aqi,
      conditionHi: desc.hi,
      conditionEn: desc.en,
    };
    cachedWeather = { fetchedAt: Date.now(), payload };
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ ok: false, city: "Delhi NCR" });
  }
}
