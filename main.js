// Головна точка входу Electron
// Відповідає за створення вікна, IPC-обробники та глобальне логування

const path = require("path");
const fs = require("fs");
const { app, BrowserWindow, ipcMain, dialog } = require("electron");

const config = require("./config.json");
const logger = require("./src/utils/logger");
const { classifyText } = require("./src/model/predict");
const { generateReport, generateJsonReport } = require("./src/utils/report");

// Створення головного вікна
function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true, // спрощено для навчального прикладу
      contextIsolation: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "src/gui/index.html"));

  // Логування відкриття вікна
  logger.info("Main window created");
}

// Подія готовності додатку
app.whenReady().then(() => {
  logger.info("App is ready");
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Закриття додатку
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    logger.info("All windows closed, quitting app");
    app.quit();
  }
});

// IPC: отримання конфігурації
ipcMain.handle("get-config", async () => {
  try {
    logger.info("IPC get-config called");
    return { config };
  } catch (error) {
    logger.error(`get-config error: ${error.stack}`);
    return { error: "Failed to load configuration." };
  }
});

ipcMain.handle("save-report-json", async (event, payload) => {
  try {
    logger.info("IPC save-report-json called");
    const { classificationResult, accuracy } = payload;

    const { filePath } = await dialog.showSaveDialog({
      title: "Save JSON report",
      defaultPath: path.join(
        app.getPath("documents"),
        "classification_report.json",
      ),
      filters: [{ name: "JSON Files", extensions: ["json"] }],
    });

    if (!filePath) {
      return { cancelled: true };
    }

    await generateJsonReport(filePath, classificationResult, accuracy);
    logger.info(`JSON report saved to ${filePath}`);
    return { success: true, filePath };
  } catch (error) {
    logger.error(`save-report-json error: ${error.stack}`);
    return { error: "Failed to save JSON report." };
  }
});

// IPC: класифікація тексту
ipcMain.handle("classify-text", async (event, text) => {
  try {
    logger.info(`IPC classify-text called with text length: ${text.length}`);
    const result = await classifyText(text);
    logger.info(`Classification result: ${JSON.stringify(result)}`);
    return { result };
  } catch (error) {
    logger.error(`classify-text error: ${error.stack}`);
    return { error: "Classification failed. Please try again." };
  }
});

// IPC: навчання моделі
ipcMain.handle("train-model", async () => {
  try {
    logger.info("IPC train-model called");
    // Викликаємо train.js як модуль
    // Щоб не дублювати логіку, просто require і викликаємо функцію
    // (train.js експортує функцію trainModel)
    // eslint-disable-next-line global-require
    const { trainModel } = require("./src/model/train");
    const trainResult = await trainModel();
    logger.info(`Training finished: ${JSON.stringify(trainResult)}`);
    return { trainResult };
  } catch (error) {
    logger.error(`train-model error: ${error.stack}`);
    return { error: "Training failed. Please check logs." };
  }
});

// IPC: отримання confusion matrix з model.json
ipcMain.handle("get-confusion-matrix", async () => {
  try {
    logger.info("IPC get-confusion-matrix called");
    const modelPath = path.join(__dirname, config.paths.model);
    if (!fs.existsSync(modelPath)) {
      logger.warn("Model file not found when requesting confusion matrix");
      return { error: "Model file not found. Train the model first." };
    }
    const raw = fs.readFileSync(modelPath, "utf8");
    const modelData = JSON.parse(raw);
    const { confusionMatrix, accuracy } = modelData;
    return { confusionMatrix, accuracy };
  } catch (error) {
    logger.error(`get-confusion-matrix error: ${error.stack}`);
    return { error: "Failed to load confusion matrix." };
  }
});

// IPC: збереження звіту
ipcMain.handle("save-report", async (event, payload) => {
  try {
    logger.info("IPC save-report called");
    const { classificationResult, accuracy } = payload;

    // Вибір шляху збереження через діалог
    const { filePath } = await dialog.showSaveDialog({
      title: "Save report",
      defaultPath: path.join(
        app.getPath("documents"),
        "classification_report.txt",
      ),
      filters: [{ name: "Text Files", extensions: ["txt"] }],
    });

    if (!filePath) {
      logger.info("User cancelled report saving");
      return { cancelled: true };
    }

    await generateReport(filePath, classificationResult, accuracy);
    logger.info(`Report saved to ${filePath}`);
    return { success: true, filePath };
  } catch (error) {
    logger.error(`save-report error: ${error.stack}`);
    return { error: "Failed to save report." };
  }
});
