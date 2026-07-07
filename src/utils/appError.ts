import { Response } from "express";
import { ApiResponse } from "./apiResponse.helper";

// Error "esperado" (validación, not found, credenciales...): su mensaje
// es seguro para mostrar al cliente. Cualquier otro error se trata como
// interno y no se filtra.
export class AppError extends Error {
  constructor(message: string, public readonly status: number = 400) {
    super(message);
    this.name = "AppError";
  }
}

// Único punto de salida de errores de los controllers: los AppError
// responden con su status y mensaje; el resto (errores de Sequelize,
// bugs, etc.) se loguea en el servidor y responde un 500 genérico para
// no exponer SQL, nombres de tablas ni stack traces.
export const handleError = (res: Response, error: unknown) => {
  if (error instanceof AppError) {
    return res.status(error.status).json(new ApiResponse(false, error.message));
  }
  console.error(error);
  return res.status(500).json(new ApiResponse(false, "Internal server error"));
};
