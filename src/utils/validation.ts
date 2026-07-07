export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmail = (email: unknown) =>
  String(email ?? "").trim().toLowerCase();

export const validateEmail = (email: string) => {
  if (!email || email.length > 100 || !EMAIL_REGEX.test(email)) {
    throw new Error("Invalid email");
  }
  return email;
};

export const validateName = (name: unknown) => {
  const clean = String(name ?? "").trim();
  if (!clean || clean.length > 50) {
    throw new Error("Name is required (max 50 characters)");
  }
  return clean;
};

export const validatePassword = (password: unknown) => {
  const value = String(password ?? "");
  if (value.length < 8 || value.length > 72) {
    throw new Error("Password must be between 8 and 72 characters");
  }
  return value;
};

export const validateCurrency = (currency: unknown) => {
  const value = String(currency ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(value)) {
    throw new Error("currency must be a 3-letter ISO code (e.g. USD, EUR, COP)");
  }
  return value;
};

export const validateCategoryType = (type: unknown) => {
  const value = String(type ?? "").trim().toUpperCase();
  if (value !== "INCOME" && value !== "EXPENSE") {
    throw new Error("type must be INCOME or EXPENSE");
  }
  return value;
};

// Período de presupuesto en formato YYYY-MM
export const validateMonth = (month: unknown) => {
  const value = String(month ?? "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new Error("month must have the format YYYY-MM");
  }
  return value;
};
