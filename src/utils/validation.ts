import { AppError } from "./appError";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Máximo representable en NUMERIC(14,2): 12 dígitos enteros + 2 decimales
const MAX_AMOUNT = 999_999_999_999.99;

export const normalizeEmail = (email: unknown) =>
  String(email ?? "").trim().toLowerCase();

export const validateEmail = (email: string) => {
  if (!email || email.length > 100 || !EMAIL_REGEX.test(email)) {
    throw new AppError("Invalid email");
  }
  return email;
};

export const validateName = (name: unknown) => {
  const clean = String(name ?? "").trim();
  if (!clean || clean.length > 50) {
    throw new AppError("Name is required (max 50 characters)");
  }
  return clean;
};

export const validatePassword = (password: unknown) => {
  const value = String(password ?? "");
  if (value.length < 8 || value.length > 72) {
    throw new AppError("Password must be between 8 and 72 characters");
  }
  return value;
};

export const validateCurrency = (currency: unknown) => {
  const value = String(currency ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(value)) {
    throw new AppError("currency must be a 3-letter ISO code (e.g. USD, EUR, COP)");
  }
  return value;
};

export const validateCategoryType = (type: unknown) => {
  const value = String(type ?? "").trim().toUpperCase();
  if (value !== "INCOME" && value !== "EXPENSE") {
    throw new AppError("type must be INCOME or EXPENSE");
  }
  return value;
};

// Período de presupuesto en formato YYYY-MM
export const validateMonth = (month: unknown) => {
  const value = String(month ?? "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new AppError("month must have the format YYYY-MM");
  }
  return value;
};

// String obligatorio con tope de longitud (respeta el VARCHAR de la BD:
// sin esto, un valor largo termina en error de Postgres → 500)
export const validateRequiredString = (
  value: unknown,
  fieldName: string,
  maxLength: number,
) => {
  const clean = String(value ?? "").trim();
  if (!clean || clean.length > maxLength) {
    throw new AppError(`${fieldName} is required (max ${maxLength} characters)`);
  }
  return clean;
};

// String opcional: undefined = no tocar el campo, null/"" = limpiarlo
export const validateOptionalString = (
  value: unknown,
  fieldName: string,
  maxLength: number,
) => {
  if (value === undefined) return undefined;
  const clean = String(value ?? "").trim();
  if (!clean) return null;
  if (clean.length > maxLength) {
    throw new AppError(`${fieldName} must have at most ${maxLength} characters`);
  }
  return clean;
};

// Color hexadecimal tipo #4caf50 (lo que usan las categorías default)
export const validateColor = (value: unknown) => {
  if (value === undefined) return undefined;
  const clean = String(value ?? "").trim();
  if (!clean) return null;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(clean)) {
    throw new AppError("color must be a hex color like #4caf50");
  }
  return clean.toLowerCase();
};

export const parseId = (value: unknown, fieldName: string) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`${fieldName} must be a valid id`);
  }
  return id;
};

// Monto positivo normalizado a 2 decimales y dentro del rango de
// NUMERIC(14,2): evita desfaces por redondeo y overflow en la BD
export const parseAmount = (value: unknown, fieldName = "amount") => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    throw new AppError(`${fieldName} must be greater than 0`);
  }
  const rounded = Math.round(amount * 100) / 100;
  if (rounded <= 0) {
    throw new AppError(`${fieldName} must be greater than 0`);
  }
  if (rounded > MAX_AMOUNT) {
    throw new AppError(`${fieldName} is too large`);
  }
  return rounded;
};

export const parseDate = (value: unknown, fieldName: string) => {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${fieldName} must be a valid date`);
  }
  return date;
};
