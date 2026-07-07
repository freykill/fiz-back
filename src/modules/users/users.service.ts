import { Op } from "sequelize";
import { User } from "../../models/user.model";
import { normalizeEmail, validateEmail, validateName } from "../../utils/validation";
import { AppError } from "../../utils/appError";

export const getMe = async (idUser: number) => {
  const user = await User.findOne({
    where: { idUser },
    attributes: ["idUser", "name", "email"]
  });

  if (!user) throw new AppError("User not found", 404);

  return user;
};

export const updateMe = async (idUser: number, payload: any) => {
  const user = await User.findOne({ where: { idUser } });
  if (!user) throw new AppError("User not found", 404);

  const cleanPayload: Partial<{ name: string; email: string; updatedAt: Date }> = {};

  if (payload.name !== undefined) {
    cleanPayload.name = validateName(payload.name);
  }

  if (payload.email !== undefined) {
    const email = validateEmail(normalizeEmail(payload.email));
    const exists = await User.findOne({
      where: { email, idUser: { [Op.ne]: idUser } },
    });
    if (exists) throw new AppError("Email already exists");
    cleanPayload.email = email;
  }

  cleanPayload.updatedAt = new Date();

  await user.update(cleanPayload);

  return {
    idUser: user.idUser,
    name: user.name,
    email: user.email,
  };
};
