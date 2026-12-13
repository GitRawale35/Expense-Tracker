import { getInrRates } from "../services/exchangeRates.js";

export async function rates(req, res, next) {
  try { return res.json(await getInrRates()); }
  catch (error) { return res.status(503).json({ message: "Currency rates are temporarily unavailable" }); }
}