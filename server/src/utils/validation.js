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

export function validateProfilePhoto(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  const { profilePhoto } = body;
  if (profilePhoto === null || profilePhoto === "") return null;
  if (typeof profilePhoto !== "string") return "Profile photo must be an image";
  if (profilePhoto.length > 180000) return "Profile photo must be 180 KB or smaller";
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(profilePhoto)) return "Profile photo must be a JPEG, PNG, or WebP image";
  return null;
}

export function validateProfileUpdate(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 80) return "Name is required and must be 80 characters or fewer";
  if (typeof body.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) return "A valid email address is required";
  if (body.currency !== undefined && !["INR", "USD", "EUR"].includes(body.currency)) return "Currency must be INR, USD, or EUR";
  if (body.theme !== undefined && !["light", "dark"].includes(body.theme)) return "Theme must be light or dark";
  if (body.timezone !== undefined && (typeof body.timezone !== "string" || body.timezone.length > 80 || !body.timezone.trim())) return "A valid timezone is required";
  return null;
}

export function validatePasswordChange(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  if (typeof body.currentPassword !== "string" || !body.currentPassword) return "Current password is required";
  if (typeof body.newPassword !== "string" || body.newPassword.length < 8 || body.newPassword.length > 72) return "New password must be between 8 and 72 characters";
  return null;
}

export function validateBudget(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  const { year, month, category = "", amount } = body;
  if (!Number.isInteger(Number(year)) || Number(year) < 2000 || Number(year) > 2100) return "Year must be between 2000 and 2100";
  if (!Number.isInteger(Number(month)) || Number(month) < 1 || Number(month) > 12) return "Month must be between 1 and 12";
  if (typeof category !== "string" || category.trim().length > 40) return "Category must be 40 characters or fewer";
  if ((typeof amount !== "number" && typeof amount !== "string") || String(amount).trim() === "" || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    return "Budget amount must be a number greater than zero";
  }
  return null;
}

export function parseBudgetPeriod(query = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query)) return { error: "Invalid budget period" };
  const now = new Date();
  const year = query.year === undefined ? now.getUTCFullYear() : Number(query.year);
  const month = query.month === undefined ? now.getUTCMonth() + 1 : Number(query.month);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return { error: "Year must be between 2000 and 2100" };
  if (!Number.isInteger(month) || month < 1 || month > 12) return { error: "Month must be between 1 and 12" };
  return { year, month };
}

export function validateSavingsGoal(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 80) return "Goal title is required and must be 80 characters or fewer";
  if ((typeof body.targetAmount !== "number" && typeof body.targetAmount !== "string") || !Number.isFinite(Number(body.targetAmount)) || Number(body.targetAmount) <= 0) return "Target amount must be greater than zero";
  if (typeof body.targetDate !== "string" || Number.isNaN(new Date(body.targetDate).getTime())) return "A valid target date is required";
  if (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 300)) return "Description must be 300 characters or fewer";
  return null;
}

export function validateGoalContribution(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  if ((typeof body.amount !== "number" && typeof body.amount !== "string") || !Number.isFinite(Number(body.amount)) || Number(body.amount) <= 0) return "Contribution amount must be greater than zero";
  if (body.date !== undefined && Number.isNaN(new Date(body.date).getTime())) return "Please provide a valid contribution date";
  if (body.note !== undefined && (typeof body.note !== "string" || body.note.length > 160)) return "Note must be 160 characters or fewer";
  return null;
}

export function validateAccount(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 60) return "Account name is required and must be 60 characters or fewer";
  if (!["bank", "cash", "upi"].includes(body.type)) return "Account type must be bank, cash, or upi";
  const openingBalance = body.openingBalance === undefined || body.openingBalance === "" ? 0 : Number(body.openingBalance);
  if (!Number.isFinite(openingBalance) || openingBalance < 0) return "Opening balance must be zero or more";
  return null;
}

export function validateTransfer(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be a JSON object";
  if (typeof body.fromAccount !== "string" || !/^[a-f\d]{24}$/i.test(body.fromAccount)) return "A valid source account is required";
  if (typeof body.toAccount !== "string" || !/^[a-f\d]{24}$/i.test(body.toAccount)) return "A valid destination account is required";
  if ((typeof body.amount !== "number" && typeof body.amount !== "string") || !Number.isFinite(Number(body.amount)) || Number(body.amount) <= 0) return "Transfer amount must be greater than zero";
  if (body.date !== undefined && Number.isNaN(new Date(body.date).getTime())) return "Please provide a valid transfer date";
  if (body.note !== undefined && (typeof body.note !== "string" || body.note.length > 200)) return "Transfer note must be 200 characters or fewer";
  return null;
}

export function validateRecurringTransaction(body = {}) {
  const problem = validateTransaction(body);
  if (problem) return problem;
  if (!["daily", "weekly", "monthly"].includes(body.frequency)) return "Frequency must be daily, weekly, or monthly";
  if (typeof body.nextRunAt !== "string" || Number.isNaN(new Date(body.nextRunAt).getTime())) return "A valid next run date is required";
  if (body.account !== undefined && body.account !== null && body.account !== "" && (typeof body.account !== "string" || !/^[a-f\d]{24}$/i.test(body.account))) return "Please select a valid account";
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
  if (body.accountId !== undefined && body.accountId !== null && body.accountId !== "" && (typeof body.accountId !== "string" || !/^[a-f\d]{24}$/i.test(body.accountId))) return "Please select a valid account";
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
