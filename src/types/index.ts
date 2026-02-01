export type LoginPayload = {
  email: string;
  password: string;
  userAgent?: string;
  ipAddress?: string;
};

export type CategoryPayload = {
  name: string;
  icon?: string;
  idUser: number;
  status?: string;
};

export type TransactionPayload = {
  amount: number;
  type: "income" | "expense";
  description: string;
  idCategory: number;
};
