import { User } from "../../models/user.model";

export const getMe = async (idUser: number) => {
  const user = await User.findOne({
    where: { idUser },
    attributes: ["idUser", "name", "email"]
  });

  if (!user) throw new Error("User not found");

  return user;
};

export const updateMe = async (idUser: number, payload: any) => {
  const user = await User.findOne({ where: { idUser } });
  if (!user) throw new Error("User not found");

  await user.update(payload);

  return {
    idUser: user.idUser,
    name: user.name,
    email: user.email,
  };
};
