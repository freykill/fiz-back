import app from "./app";
import { sequelize } from "./config/database";
import { validateEnv } from "./config/env";

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    validateEnv();

    await sequelize.authenticate();
    console.log("DB conectada correctamente.");

    // await sequelize.sync();
    // console.log("Modelos sincronizados.");

    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Error al iniciar el servidor:", error);
    // Salir con error para que Docker (--restart) reinicie el contenedor
    process.exit(1);
  }
})();
