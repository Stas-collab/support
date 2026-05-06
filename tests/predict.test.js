const { classifyText } = require("../src/model/predict");
const { generateJsonReport } = require("../src/utils/report");
const fs = require("fs");
const path = require("path");

test("Генерація JSON звіту", async () => {
  const testPath = path.join(__dirname, "test-report.json");
  await generateJsonReport(
    testPath,
    { text: "Тест", label: "технічне", confidence: 95 },
    0.95,
  );
  const file = fs.readFileSync(testPath, "utf8");
  const data = JSON.parse(file);
  expect(data.lastClassification.predictedCategory).toBe("технічне");
  fs.unlinkSync(testPath); // прибираємо тестовий файл
});

test("Класифікація технічного звернення", async () => {
  const result = await classifyText("Не працює кнопка входу");
  expect(result.label).toBe("технічне");
});

test("Класифікація фінансового звернення", async () => {
  const result = await classifyText("Мені двічі списало гроші");
  expect(result.label).toBe("фінансове");
});

test("Класифікація інформаційного звернення", async () => {
  const result = await classifyText("Як змінити пароль?");
  expect(result.label).toBe("інформаційне");
});
