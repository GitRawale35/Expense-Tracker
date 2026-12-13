let cachedRates = null;
let cachedAt = 0;

export async function getInrRates() {
  if (cachedRates && Date.now() - cachedAt < 60 * 60 * 1000) return cachedRates;
  const response = await fetch("https://open.er-api.com/v6/latest/INR", { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error("Exchange rate provider is unavailable");
  const data = await response.json();
  if (data.result !== "success" || !data.rates?.USD || !data.rates?.EUR) throw new Error("Exchange rate provider returned invalid rates");
  cachedRates = { base: "INR", rates: { INR: 1, USD: data.rates.USD, EUR: data.rates.EUR }, updatedAt: data.time_last_update_utc };
  cachedAt = Date.now();
  return cachedRates;
}