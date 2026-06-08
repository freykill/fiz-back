import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { Op } from "sequelize";
import { User } from "../../models/user.model";
import { Session } from "../../models/sessions.model";
import { ResetPassword } from "../../models/resetPassword.model";
import { LoginPayload } from "../../types";

export const register = async ({ name, email, password }: { name: string; email: string; password: string }) => {
  const exists = await User.findOne({ where: { email } });
  if (exists) throw new Error("Email already exists");

  const hash = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    passwordHash: hash,
    updatedAt: new Date(),
    createdAt: new Date(),
    status: "A",
  });

  return {
    id_user: user.idUser,
    name: user.name,
    email: user.email,
  };
};

export const login = async ({ email, password, userAgent, ipAddress }: LoginPayload) => {
  const user = await User.findOne({ where: { email } });
  if (!user) throw new Error("Invalid credentials");

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new Error("Invalid credentials");

  const accessToken = jwt.sign({ id: user.idUser }, process.env.JWT_SECRET!, { expiresIn: "15m" });
  const refreshToken = jwt.sign({ id: user.idUser }, process.env.JWT_REFRESH_SECRET!, { expiresIn: "7d" });

  const users = {
    idUser: user.idUser,
    name: user.name,
    email: user.email,
  };

  await Session.create({
    idUser: user.idUser,
    refreshToken: refreshToken,
    userAgent: userAgent || "",
    ipAddress: ipAddress || "",
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
    revokedAt: null,
  });

  return { accessToken, refreshToken, users };
};

export const refreshToken = async (refreshToken: string) => {

  const session = await Session.findOne({
    where: {
      refreshToken,
      revokedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
  });

  if (!session) throw new Error("Invalid refresh token");

  try {
    const decoded: any = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET!,
    );
    const accessToken = jwt.sign({ id: decoded.id }, process.env.JWT_SECRET!, {
      expiresIn: "15m",
    });
    return { accessToken };
  } catch (error) {
    
    await Session.update({ revokedAt: new Date() }, { where: { idUser: session.idUser, refreshToken } });

  
    throw new Error("Invalid refresh token");
  }
  

};

export const forgotPassword = async (email: string) => {
  const user = await User.findOne({ where: { email } });
  if (!user) throw new Error("Email not found");

  const token = crypto.randomBytes(30).toString("hex");

  await ResetPassword.create({
    idUser: user.idUser,
    token,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 3600 * 1000),
  });

  return { token };
};

export const resetPassword = async (token: string, password: string) => {
  const record = await ResetPassword.findOne({
    where: { token, usedAt: null },
  });

  if (!record) throw new Error("Invalid token");
  if (record.expiresAt < new Date()) throw new Error("Token expired");

  const hash = await bcrypt.hash(password, 10);

  await User.update({ passwordHash: hash }, { where: { idUser: record.idUser } });

  await record.update({ usedAt: new Date() });

  return { reset: true };
};

export const logout = async (refreshToken: string) => {
  const record = await Session.findOne({
    where: { refreshToken, revokedAt: null },
  });

  if (!record) throw new Error("Invalid refresh token");
  await Session.update({ revokedAt: new Date() }, { where: { idUser: record.idUser, refreshToken } });

  return { logout: true };
};
