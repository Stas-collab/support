// Генерація текстового звіту про класифікацію та точність моделі

const fs = require("fs");
const path = require("path");
const config = require("../../config.json");
const logger = require("./logger");

/**
 * Генерує та зберігає звіт у .txt файл
 * @param {string} filePath - повний шлях до файлу
 * @param {Object} classificationResult - результат класифікації
 * @param {number} accuracy - точність моделі
 */
async function generateReport(filePath, classificationResult, accuracy) {
  try {
    logger.info(`Generating report at ${filePath}`);

    const lines = [];
    lines.push("Support Ticket Classification Report");
    lines.push("===================================");
    lines.push(`App version: ${config.version}`);
    lines.push("");
    lines.push("Last classification:");
    lines.push(`  Text: ${classificationResult.text}`);
    lines.push(`  Predicted category: ${classificationResult.label}`);
    lines.push(`  Confidence: ${classificationResult.confidence.toFixed(2)}%`);
    lines.push("");
    lines.push("Model:");
    lines.push(`  Accuracy: ${(accuracy * 100).toFixed(2)}%`);
    lines.push("");
    lines.push(`Generated at: ${new Date().toISOString()}`);
    lines.push("");

    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filePath, lines.join("\n"), "utf8");
  } catch (error) {
    logger.error(`generateReport error: ${error.stack}`);
    throw error;
  }
}

async function generateJsonReport(filePath, classificationResult, accuracy) {
  try {
    logger.info(`Generating JSON report at ${filePath}`);

    const report = {
      appVersion: config.version,
      generatedAt: new Date().toISOString(),
      lastClassification: {
        text: classificationResult.text,
        predictedCategory: classificationResult.label,
        confidence: parseFloat(classificationResult.confidence.toFixed(2)),
      },
      model: {
        accuracy: parseFloat((accuracy * 100).toFixed(2)),
      },
    };

    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filePath, JSON.stringify(report, null, 2), "utf8");
    logger.info(`JSON report saved to ${filePath}`);
  } catch (error) {
    logger.error(`generateJsonReport error: ${error.stack}`);
    throw error;
  }
}

module.exports = {
  generateReport,
  generateJsonReport,
};
