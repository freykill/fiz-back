import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { Op } from "sequelize";
import { User } from "../../models/user.model";
import { Session } from "../../models/sessions.model";
import { ResetPassword } from "../../models/resetPassword.model";
import { Category } from "../../models/categories.model";
import { LoginPayload } from "../../types";
import { normalizeEmail, validateEmail, validateName, validatePassword } from "../../utils/validation";
import { AppError } from "../../utils/appError";
import { sequelize } from "../../config/database";

const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Los refresh tokens se guardan hasheados: si alguien lee la tabla de
// sesiones no puede usarlos.
const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

const signAccessToken = (idUser: number) =>
  jwt.sign({ id: idUser }, process.env.JWT_SECRET!, { expiresIn: "15m" });

// jti aleatorio: garantiza que cada refresh token sea único aunque se
// firmen dos en el mismo segundo (clave para que la rotación funcione)
const signRefreshToken = (idUser: number) =>
  jwt.sign(
    { id: idUser, jti: crypto.randomBytes(8).toString("hex") },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: "7d" },
  );

// Categorías iniciales para que la app no arranque vacía
const DEFAULT_CATEGORIES = [
  { name: "Salario", type: "INCOME", color: "#4caf50" },
  { name: "Otros ingresos", type: "INCOME", color: "#8bc34a" },
  { name: "Comida", type: "EXPENSE", color: "#ff9800" },
  { name: "Transporte", type: "EXPENSE", color: "#03a9f4" },
  { name: "Vivienda", type: "EXPENSE", color: "#9c27b0" },
  { name: "Salud", type: "EXPENSE", color: "#f44336" },
  { name: "Entretenimiento", type: "EXPENSE", color: "#e91e63" },
  { name: "Compras", type: "EXPENSE", color: "#795548" },
  { name: "Servicios", type: "EXPENSE", color: "#607d8b" },
  { name: "Otros gastos", type: "EXPENSE", color: "#9e9e9e" },
];

export const register = async ({ name, email, password }: { name: string; email: string; password: string }) => {
  const cleanName = validateName(name);
  const cleanEmail = validateEmail(normalizeEmail(email));
  const cleanPassword = validatePassword(password);

  const exists = await User.findOne({ where: { email: cleanEmail } });
  if (exists) throw new AppError("Email already exists");

  const hash = await bcrypt.hash(cleanPassword, 10);

  // Transacción: si fallan las categorías default no queda un usuario a medias
  const user = await sequelize.transaction(async (t) => {
    const newUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash: hash,
      updatedAt: new Date(),
      createdAt: new Date(),
      status: "A",
    }, { transaction: t });

    await Category.bulkCreate(
      DEFAULT_CATEGORIES.map((cat) => ({
        ...cat,
        idUser: newUser.idUser,
        createdAt: new Date(),
      })),
      { transaction: t },
    );

    return newUser;
  });

  return {
    id_user: user.idUser,
    name: user.name,
    email: user.email,
  };
};

export const login = async ({ email, password, userAgent, ipAddress }: LoginPayload) => {
  const user = await User.findOne({ where: { email: normalizeEmail(email) } });
  if (!user) throw new AppError("Invalid credentials", 401);

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError("Invalid credentials", 401);

  // status 'A' = activo; cualquier otro valor bloquea el acceso
  if (user.status && user.status !== "A") {
    throw new AppError("User account is disabled", 403);
  }

  const accessToken = signAccessToken(user.idUser);
  const refreshToken = signRefreshToken(user.idUser);

  const users = {
    idUser: user.idUser,
    name: user.name,
    email: user.email,
  };

  // Limpieza oportunista: sesiones vencidas o revocadas del usuario
  await Session.destroy({
    where: {
      idUser: user.idUser,
      [Op.or]: [
        { expiresAt: { [Op.lt]: new Date() } },
        { revokedAt: { [Op.ne]: null } },
      ],
    },
  });

  await Session.create({
    idUser: user.idUser,
    refreshToken: hashToken(refreshToken),
    // Truncados al tamaño de la columna: un user-agent largo no debe
    // hacer fallar el login
    userAgent: (userAgent || "").slice(0, 255),
    ipAddress: (ipAddress || "").slice(0, 50),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    createdAt: new Date(),
    revokedAt: null,
  });

  await user.update({ lastLoginAt: new Date() });

  return { accessToken, refreshToken, users };
};

export const refreshToken = async (token: string) => {
  const session = await Session.findOne({
    where: {
      refreshToken: hashToken(token),
      revokedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
  });

  if (!session) throw new AppError("Invalid refresh token", 401);

  try {
    const decoded: any = jwt.verify(token, process.env.JWT_REFRESH_SECRET!);

    // Rotación: cada refresh invalida el token anterior y entrega uno nuevo
    const accessToken = signAccessToken(decoded.id);
    const newRefreshToken = signRefreshToken(decoded.id);

    await session.update({
      refreshToken: hashToken(newRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    });

    return { accessToken, refreshToken: newRefreshToken };
  } catch (error) {
    await session.update({ revokedAt: new Date() });
    throw new AppError("Invalid refresh token", 401);
  }
};

export const forgotPassword = async (email: string) => {
  const user = await User.findOne({ where: { email: normalizeEmail(email) } });
  if (!user) throw new AppError("Email not found", 404);

  const token = crypto.randomBytes(30).toString("hex");

  await ResetPassword.create({
    idUser: user.idUser,
    token,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 3600 * 1000),
  });

  // OJO: el token debe enviarse por email (utils/mail pendiente), nunca
  // devolverse en la respuesta HTTP. Por eso la ruta sigue deshabilitada.
  return { token };
};

export const resetPassword = async (token: string, password: string) => {
  const cleanPassword = validatePassword(password);

  const record = await ResetPassword.findOne({
    where: { token, usedAt: null },
  });

  if (!record) throw new AppError("Invalid token");
  if (record.expiresAt < new Date()) throw new AppError("Token expired");

  const hash = await bcrypt.hash(cleanPassword, 10);

  await User.update({ passwordHash: hash }, { where: { idUser: record.idUser } });

  await record.update({ usedAt: new Date() });

  return { reset: true };
};

export const logout = async (token: string) => {
  const record = await Session.findOne({
    where: { refreshToken: hashToken(token), revokedAt: null },
  });

  if (!record) throw new AppError("Invalid refresh token", 401);
  await record.update({ revokedAt: new Date() });

  return { logout: true };
};
