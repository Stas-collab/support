// Логер на базі winston
// Логує всі дії та помилки у файл app.log

const path = require("path");
const winston = require("winston");
const config = require("../../config.json");

// Формат логів: [timestamp] [level] message
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(
      (info) => `[${info.timestamp}] [${info.level}] ${info.message}`,
    ),
  ),
  transports: [
    new winston.transports.File({
      filename: path.join(__dirname, "..", "..", config.paths.log),
    }),
  ],
});

// Додатково можна логувати в консоль у режимі розробки
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  );
}

module.exports = logger;
