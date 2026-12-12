const allowedTypes = ["income", "expense"];

export function validateRegistration(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  const { name, email, password } = body;
  if (typeof name !== "string" || !name.trim()) return "Name is required";
  if (name.trim().length > 80) return "Name must be 80 characters or fewer";
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "A valid email address is required";
  if (typeof password !== "string" || password.length < 8) return "Password must be at least 8 characters";
  if (password.length > 72) return "Password must be 72 characters or fewer";
  return null;
}

export function validateLogin(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  const { email, password } = body;
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return "Email and password are required";
  }
  return null;
}

export function validateTransaction(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  const { title, amount, type, category, description = "", date } = body;
  if (typeof title !== "string" || !title.trim()) return "Title is required";
  if (title.trim().length > 100) return "Title must be 100 characters or fewer";
  if (typeof category !== "string" || !category.trim()) return "Category is required";
  if (category.trim().length > 40) return "Category must be 40 characters or fewer";
  if (!allowedTypes.includes(type)) return "Type must be income or expense";
  if ((typeof amount !== "number" && typeof amount !== "string") || String(amount).trim() === "" || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    return "Amount must be a number greater than zero";
  }
  if (typeof description !== "string" || description.length > 500) return "Description must be 500 characters or fewer";
  if (date !== undefined && date !== "" && Number.isNaN(new Date(date).getTime())) return "Please provide a valid date";
  return null;
}

export function parseDateRange(query = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query)) return { error: "Invalid date range" };
  const range = {};
  if ((query.from !== undefined && typeof query.from !== "string") || (query.to !== undefined && typeof query.to !== "string")) return { error: "Date filters must be single date strings" };
  if (query.from) {
    const from = new Date(query.from);
    if (Number.isNaN(from.getTime())) return { error: "Invalid 'from' date" };
    range.$gte = from;
  }
  if (query.to) {
    const to = new Date(query.to);
    if (Number.isNaN(to.getTime())) return { error: "Invalid 'to' date" };
    to.setHours(23, 59, 59, 999);
    range.$lte = to;
  }
  if (range.$gte && range.$lte && range.$gte > range.$lte) return { error: "'from' date must be before 'to' date" };
  return { range: Object.keys(range).length ? range : null };
}
