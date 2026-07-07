import dotenv from "dotenv";

dotenv.config();

const REQUIRED_ENV = [
  "DB_NAME",
  "DB_USER",
  "DB_PASS",
  "DB_HOST",
  "DB_PORT",
  "JWT_SECRET",
  "JWT_REFRESH_SECRET",
] as const;

// Falla al arranque (y no en el primer request) si falta configuración:
// sin esto, un JWT_SECRET ausente recién explota en el primer login.
export const validateEnv = () => {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);

  if (missing.length) {
    console.error(
      `Faltan variables de entorno: ${missing.join(", ")} (ver .env.example)`,
    );
    process.exit(1);
  }

  if (process.env.JWT_SECRET === process.env.JWT_REFRESH_SECRET) {
    console.error("JWT_SECRET y JWT_REFRESH_SECRET deben ser secretos distintos");
    process.exit(1);
  }
};
