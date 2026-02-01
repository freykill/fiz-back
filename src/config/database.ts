import { Sequelize } from "sequelize";
import dotenv from "dotenv";

dotenv.config();

// Forma moderna (objeto de configuración recomendado)
export const sequelize = new Sequelize({
  database: process.env.DB_NAME as string, // Nombre de la base de datos
  username: process.env.DB_USER as string, // Usuario de la base de datos
  password: process.env.DB_PASS as string, // Contraseña del usuario
  host: process.env.DB_HOST as string,     // Host del servidor de la base de datos
  port: Number(process.env.DB_PORT),       // Puerto de conexión
  dialect: "postgres",                    // Tipo de base de datos (postgres, mysql, etc.)
  logging: false,                          // Mostrar logs de SQL (true/false o función)
  // pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }, // Configuración de pool de conexiones
  // define: { timestamps: false },         // Opciones globales para modelos (ej: desactivar timestamps)
  // timezone: "-03:00",                   // Zona horaria para la conexión
  // dialectOptions: { ssl: true },         // Opciones específicas del dialecto (ej: SSL)
  // retry: { max: 3 },                     // Opciones de reintento de conexión
  // hooks: { beforeConnect: () => {} },    // Hooks globales (ej: antes de conectar)
});

// Forma clásica (argumentos separados)
/*
const sequelize = new Sequelize(
  process.env.DB_NAME as string, // Nombre de la base de datos
  process.env.DB_USER as string, // Usuario
  process.env.DB_PASS as string, // Contraseña
  {
    host: process.env.DB_HOST as string, // Host
    port: Number(process.env.DB_PORT),   // Puerto
    dialect: "postgres",                // Tipo de base de datos
    logging: false,                      // Logs SQL
    // pool, define, timezone, dialectOptions, retry, hooks, etc.
  }
);
*/

// Parámetros posibles:
/*
database: string;        // Nombre de la base de datos
username: string;        // Usuario
password: string;        // Contraseña
host: string;            // Host
port: number;            // Puerto
dialect: "postgres" | "mysql" | "sqlite" | "mariadb" | "mssql"; // Tipo de base de datos
logging: boolean | Function; // Mostrar logs SQL o función personalizada
pool: {                  // Pool de conexiones
  max: number;           // Máximo de conexiones
  min: number;           // Mínimo de conexiones
  acquire: number;       // Tiempo máximo para adquirir una conexión
  idle: number;          // Tiempo máximo de inactividad
};
define: object;          // Opciones globales para modelos (ej: timestamps, paranoid)
timezone: string;        // Zona horaria
ssl: boolean | object;   // Usar SSL (si el servidor lo requiere)
dialectOptions: object;  // Opciones específicas del dialecto (ej: SSL, charset)
storage: string;         // Ruta de archivo para SQLite
retry: object;           // Opciones de reintento de conexión
hooks: object;           // Hooks globales (ej: beforeConnect, afterConnect)
*/
