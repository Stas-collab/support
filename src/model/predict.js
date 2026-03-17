const fs = require("fs");
const path = require("path");
const { NlpManager } = require("node-nlp");
const logger = require("../utils/logger");

async function classifyText(text) {
  try {
    const modelPath = path.join(__dirname, "model.json");

    if (!fs.existsSync(modelPath)) {
      throw new Error("Файл моделі не знайдено. Спочатку навчіть модель.");
    }

    const raw = fs.readFileSync(modelPath, "utf8");
    const modelData = JSON.parse(raw);

    const manager = new NlpManager({ languages: ["uk"], forceNER: false });
    manager.import(modelData.model);

    const result = await manager.process("uk", text);

    return {
      label: result.intent,
      confidence: Math.round(result.score * 100),
      text,
    };
  } catch (error) {
    logger.error("classifyText error: " + error.stack);
    throw error;
  }
}

module.exports = { classifyText };
