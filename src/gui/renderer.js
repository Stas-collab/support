// Логіка інтерфейсу (renderer process)
// Взаємодія з main process через IPC, валідація, оновлення UI, побудова графіка

/* eslint-disable no-undef */

const { ipcRenderer } = require("electron");

let confusionChart = null;
let lastClassificationResult = null;
let lastAccuracy = null;

// Ініціалізація інтерфейсу після завантаження DOM
window.addEventListener("DOMContentLoaded", async () => {
  const ticketTextEl = document.getElementById("ticketText");
  const classifyBtn = document.getElementById("classifyBtn");
  const trainBtn = document.getElementById("trainBtn");
  const saveReportBtn = document.getElementById("saveReportBtn");
  const errorMessageEl = document.getElementById("errorMessage");
  const resultCategoryEl = document.getElementById("resultCategory");
  const resultConfidenceEl = document.getElementById("resultConfidence");
  const modelAccuracyEl = document.getElementById("modelAccuracy");
  const confusionCanvas = document.getElementById("confusionChart");

  // Завантаження конфігурації (для майбутніх налаштувань UI)
  try {
    const cfgResponse = await ipcRenderer.invoke("get-config");
    if (cfgResponse.error) {
      // Показуємо помилку користувачу
      alert(`Помилка завантаження конфігурації: ${cfgResponse.error}`);
    }
  } catch (error) {
    alert("Сталася помилка при завантаженні конфігурації.");
  }

  // Функція оновлення confusion matrix графіка
  async function updateConfusionMatrix() {
    try {
      const response = await ipcRenderer.invoke("get-confusion-matrix");
      if (response.error) {
        modelAccuracyEl.textContent = response.error;
        return;
      }

      const { confusionMatrix, accuracy } = response;
      lastAccuracy = accuracy;

      modelAccuracyEl.textContent = `${(accuracy * 100).toFixed(2)}%`;

      const labels = Object.keys(confusionMatrix);
      const dataMatrix = labels.map((actual) =>
        labels.map((predicted) => confusionMatrix[actual][predicted]),
      );

      const datasets = labels.map((label, rowIndex) => ({
        label: `Actual: ${label}`,
        data: dataMatrix[rowIndex],
      }));

      if (confusionChart) {
        confusionChart.destroy();
      }

      confusionChart = new Chart(confusionCanvas, {
        type: "bar",
        data: {
          labels,
          datasets,
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              position: "top",
            },
            title: {
              display: true,
              text: "Confusion Matrix",
            },
          },
          scales: {
            x: {
              stacked: true,
            },
            y: {
              stacked: true,
              beginAtZero: true,
            },
          },
        },
      });
    } catch (error) {
      alert("Не вдалося завантажити confusion matrix. Перевірте логи.");
    }
  }

  const saveReportJsonBtn = document.getElementById("saveReportJsonBtn");

  saveReportJsonBtn.addEventListener("click", async () => {
    try {
      if (!lastClassificationResult) {
        alert("Спочатку виконайте класифікацію, щоб зберегти звіт.");
        return;
      }

      const response = await ipcRenderer.invoke("save-report-json", {
        classificationResult: lastClassificationResult,
        accuracy: lastAccuracy || 0,
      });

      if (response.cancelled) return;

      if (response.error) {
        alert(`Помилка збереження звіту: ${response.error}`);
        return;
      }

      alert(`JSON звіт збережено: ${response.filePath}`);
    } catch (error) {
      alert("Сталася помилка при збереженні JSON звіту. Перевірте логи.");
    }
  });
  // Початкове завантаження confusion matrix (якщо модель вже є)
  updateConfusionMatrix();

  // Обробник кнопки "Класифікувати"
  classifyBtn.addEventListener("click", async () => {
    try {
      errorMessageEl.textContent = "";
      const text = ticketTextEl.value.trim();

      if (!text) {
        errorMessageEl.textContent = "Поле тексту не може бути порожнім.";
        return;
      }

      const response = await ipcRenderer.invoke("classify-text", text);

      if (response.error) {
        alert(`Помилка класифікації: ${response.error}`);
        return;
      }

      const { result } = response;
      lastClassificationResult = result;

      resultCategoryEl.textContent = result.label;
      resultConfidenceEl.textContent = `${result.confidence.toFixed(2)}%`;
    } catch (error) {
      alert("Сталася помилка при класифікації. Перевірте логи.");
    }
  });

  // Обробник кнопки "Навчити модель"
  trainBtn.addEventListener("click", async () => {
    try {
      const response = await ipcRenderer.invoke("train-model");

      if (response.error) {
        alert(`Помилка навчання: ${response.error}`);
        return;
      }

      const { trainResult } = response;
      lastAccuracy = trainResult.accuracy;

      modelAccuracyEl.textContent = `${(trainResult.accuracy * 100).toFixed(2)}%`;

      alert("Модель успішно навчена.");
      updateConfusionMatrix();
    } catch (error) {
      alert("Сталася помилка при навчанні моделі. Перевірте логи.");
    }
  });

  // Обробник кнопки "Зберегти звіт у .txt"
  saveReportBtn.addEventListener("click", async () => {
    try {
      if (!lastClassificationResult) {
        alert("Спочатку виконайте класифікацію, щоб зберегти звіт.");
        return;
      }

      const response = await ipcRenderer.invoke("save-report", {
        classificationResult: lastClassificationResult,
        accuracy: lastAccuracy || 0,
      });

      if (response.cancelled) {
        return;
      }

      if (response.error) {
        alert(`Помилка збереження звіту: ${response.error}`);
        return;
      }

      alert(`Звіт збережено: ${response.filePath}`);
    } catch (error) {
      alert("Сталася помилка при збереженні звіту. Перевірте логи.");
    }
  });
});
