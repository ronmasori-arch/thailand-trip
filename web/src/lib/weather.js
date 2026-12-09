const KEY = "dt-weather";

async function openMeteo(lat, lng, day) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=Asia%2FBangkok&start_date=${day}&end_date=${day}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("weather");
  const body = await res.json();
  const i = 0;
  return {
    provider: "open-meteo",
    fetchedAt: new Date().toISOString(),
    max: body.daily?.temperature_2m_max?.[i],
    min: body.daily?.temperature_2m_min?.[i],
    rain: body.daily?.precipitation_probability_max?.[i],
    sunrise: body.daily?.sunrise?.[i],
    sunset: body.daily?.sunset?.[i],
  };
}

const providers = { "open-meteo": openMeteo };

export async function forecast(lat, lng, day, provider = "open-meteo") {
  const cacheKey = `${provider}:${lat}:${lng}:${day}`;
  const cache = JSON.parse(localStorage.getItem(KEY) || "{}");
  if (typeof navigator !== "undefined" && navigator.onLine === false) return cache[cacheKey] || null;
  try {
    const row = await providers[provider](lat, lng, day);
    cache[cacheKey] = row;
    localStorage.setItem(KEY, JSON.stringify(cache));
    return row;
  } catch {
    return cache[cacheKey] || null;
  }
}
