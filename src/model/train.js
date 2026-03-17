const fs = require("fs");
const path = require("path");
const { NlpManager } = require("node-nlp");
const config = require("../../config.json");
const logger = require("../utils/logger");

function computeConfusionMatrix(trueLabels, predictedLabels, classes) {
  const matrix = {};
  classes.forEach((c) => {
    matrix[c] = {};
    classes.forEach((c2) => (matrix[c][c2] = 0));
  });
  for (let i = 0; i < trueLabels.length; i++) {
    matrix[trueLabels[i]][predictedLabels[i]] += 1;
  }
  return matrix;
}

async function trainModel() {
  try {
    logger.info("Training started");

    const datasetPath = path.join(__dirname, "..", "data", "dataset.json");
    const modelPath = path.join(__dirname, "model.json");

    const raw = fs.readFileSync(datasetPath, "utf8");
    const dataset = JSON.parse(raw);

    const manager = new NlpManager({ languages: ["uk"], forceNER: false });

    dataset.forEach((item) => {
      manager.addDocument("uk", item.text, item.category);
    });

    await manager.train();

    const trueLabels = [];
    const predictedLabels = [];

    for (const item of dataset) {
      const result = await manager.process("uk", item.text);
      predictedLabels.push(result.intent);
      trueLabels.push(item.category);
    }

    const correct = trueLabels.filter(
      (v, i) => v === predictedLabels[i],
    ).length;
    const accuracy = correct / trueLabels.length;

    const confusionMatrix = computeConfusionMatrix(
      trueLabels,
      predictedLabels,
      config.model.classes,
    );

    const finalModel = {
      version: config.version,
      createdAt: new Date().toISOString(),
      model: manager.export(),
      confusionMatrix,
      accuracy,
      classes: config.model.classes,
    };

    fs.writeFileSync(modelPath, JSON.stringify(finalModel, null, 2), "utf8");

    logger.info(`Training finished: accuracy=${accuracy}`);
    logger.info("Model saved");

    return { accuracy, confusionMatrix, modelPath };
  } catch (error) {
    logger.error(error.stack);
    throw error;
  }
}

module.exports = { trainModel };

if (require.main === module) {
  trainModel()
    .then(() => console.log("Training completed manually"))
    .catch((err) => console.error("Training error:", err));
}
