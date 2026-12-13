let selectedCurrency = "INR";
let exchangeRates = { INR: 1 };

export function setDisplayCurrency(currency) {
  if (["INR", "USD", "EUR"].includes(currency)) selectedCurrency = currency;
}

export function setExchangeRates(rates) {
  if (rates && Number(rates.INR) === 1) {
    exchangeRates = rates;
    try { localStorage.setItem("expense_fx_rates", JSON.stringify(rates)); } catch {}
  }
}

try {
  const storedRates = JSON.parse(localStorage.getItem("expense_fx_rates") || "null");
  if (storedRates && Number(storedRates.INR) === 1) exchangeRates = storedRates;
} catch {}

export function formatMoney(value, currency = selectedCurrency) {
  const rate = exchangeRates[currency] || 1;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format((Number(value) || 0) * rate);
}