const { classifyText } = require("../src/model/predict");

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
