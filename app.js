// ====== DOM ======
const form = document.querySelector("#form");

const capitalInput = document.querySelector("#capital");
const tasaInput = document.querySelector("#tasa");
const aniosInput = document.querySelector("#anios");
const frecuenciaSelect = document.querySelector("#frecuencia");
const aporteMensualInput = document.querySelector("#aporteMensual");

const invertidoEl = document.querySelector("#invertido");
const montoFinalEl = document.querySelector("#montoFinal");
const gananciaEl = document.querySelector("#ganancia");

const tbodyTabla = document.querySelector("#tbodyTabla");
const btnToggleTabla = document.querySelector("#btnToggleTabla");
const tablaWrap = document.querySelector("#tablaWrap");
const btnEjemplo = document.querySelector("#btnEjemplo");

// ====== Chart refs ======
let barChart, lineChart, pieChart;

// ====== Helpers ======
const formatARS = (value) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(value);

const clampNumber = (n) => (Number.isFinite(n) ? n : 0);

// Convierte una tasa nominal anual con capitalización n a:
// - tasa efectiva anual
// - tasa efectiva mensual (para simular mes a mes)
function tasasEfectivas(tasaAnualPct, n) {
  const r = tasaAnualPct / 100;
  const effAnnual = Math.pow(1 + r / n, n) - 1;
  const effMonthly = Math.pow(1 + effAnnual, 1 / 12) - 1;
  return { effAnnual, effMonthly };
}

// Simulación mes a mes con aporte al final de cada mes
function simular({ capitalInicial, tasaAnualPct, anios, n, aporteMensual }) {
  const months = Math.round(anios * 12);
  const { effMonthly } = tasasEfectivas(tasaAnualPct, n);

  let balance = capitalInicial;
  let invertido = capitalInicial;

  const rows = [];
  const labels = [];
  const seriesBalance = [];
  const seriesInvertido = [];

  for (let m = 1; m <= months; m++) {
    // 1) crece por interés del mes
    balance *= (1 + effMonthly);

    // 2) aporte al final del mes
    if (aporteMensual > 0) {
      balance += aporteMensual;
      invertido += aporteMensual;
    }

    const ganancia = balance - invertido;

    labels.push(`Mes ${m}`);
    seriesBalance.push(balance);
    seriesInvertido.push(invertido);

    rows.push({
      mes: m,
      invertido,
      balance,
      ganancia,
    });
  }

  return {
    months,
    invertido,
    montoFinal: balance,
    ganancia: balance - invertido,
    labels,
    seriesBalance,
    seriesInvertido,
    rows,
  };
}

function destroyCharts() {
  if (barChart) barChart.destroy();
  if (lineChart) lineChart.destroy();
  if (pieChart) pieChart.destroy();
  barChart = lineChart = pieChart = null;
}

function setChartDefaults() {
  // Asegura buena visibilidad en tema oscuro
  Chart.defaults.color = "rgba(234,240,255,.85)";
  Chart.defaults.borderColor = "rgba(234,240,255,.18)";
  Chart.defaults.font.family = "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif";
}

function renderCharts({ invertido, ganancia, montoFinal, labels, seriesBalance, seriesInvertido }) {
  destroyCharts();
  setChartDefaults();

  // Colors (alegres)
  const cInvertido = "rgba(6,182,212,.85)";
  const cGanancia = "rgba(34,197,94,.85)";
  const cFinal = "rgba(124,58,237,.85)";

  // ===== Bar (Invertido vs Ganancia vs Final) =====
  const barCtx = document.getElementById("barChart");
  barChart = new Chart(barCtx, {
    type: "bar",
    data: {
      labels: ["Invertido", "Ganancia", "Final"],
      datasets: [{
        label: "ARS",
        data: [invertido, ganancia, montoFinal],
        backgroundColor: [cInvertido, cGanancia, cFinal],
        borderWidth: 0,
        borderRadius: 12,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => formatARS(ctx.raw),
          },
        },
      },
      scales: {
        y: {
          ticks: {
            callback: (v) => new Intl.NumberFormat("es-AR").format(v),
          },
          grid: { color: "rgba(234,240,255,.10)" },
        },
        x: { grid: { display: false } },
      },
    },
  });

  // ===== Pie (Invertido vs Ganancia) =====
  const pieCtx = document.getElementById("pieChart");
  pieChart = new Chart(pieCtx, {
    type: "doughnut",
    data: {
      labels: ["Invertido", "Ganancia"],
      datasets: [{
        data: [invertido, Math.max(0, ganancia)],
        backgroundColor: [cInvertido, cGanancia],
        borderColor: "rgba(0,0,0,0)",
        borderWidth: 0,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 14 } },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ${formatARS(ctx.raw)}`,
          },
        },
      },
    },
  });

  // ===== Line (evolución mes a mes) =====
  const lineCtx = document.getElementById("lineChart");
  lineChart = new Chart(lineCtx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Balance",
          data: seriesBalance,
          borderColor: cFinal,
          backgroundColor: "rgba(124,58,237,.12)",
          fill: true,
          tension: 0.25,
          pointRadius: 0,
          borderWidth: 3,
        },
        {
          label: "Invertido",
          data: seriesInvertido,
          borderColor: cInvertido,
          backgroundColor: "rgba(6,182,212,.08)",
          fill: false,
          tension: 0.25,
          pointRadius: 0,
          borderWidth: 2,
          borderDash: [6, 6],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatARS(ctx.raw)}`,
          },
        },
      },
      scales: {
        y: {
          grid: { color: "rgba(234,240,255,.10)" },
          ticks: {
            callback: (v) => new Intl.NumberFormat("es-AR").format(v),
          },
        },
        x: {
          grid: { display: false },
          ticks: {
            // muestra menos labels para que no se amontonen
            maxTicksLimit: 10,
          },
        },
      },
    },
  });
}

function renderTable(rows) {
  tbodyTabla.innerHTML = rows
    .map((r) => {
      const gan = r.ganancia;
      const ganClass = gan >= 0 ? "pos" : "neg";
      return `
        <tr>
          <td>${r.mes}</td>
          <td>${formatARS(r.invertido)}</td>
          <td>${formatARS(r.balance)}</td>
          <td class="${ganClass}">${formatARS(gan)}</td>
        </tr>
      `;
    })
    .join("");
}

// Agregamos un toque visual a la ganancia en la tabla
const styleExtra = document.createElement("style");
styleExtra.textContent = `
  .pos{ color: rgba(34,197,94,.95); font-weight: 900; }
  .neg{ color: rgba(239,68,68,.95); font-weight: 900; }
`;
document.head.appendChild(styleExtra);

// ====== Eventos ======
btnToggleTabla.addEventListener("click", () => {
  const hidden = tablaWrap.style.display === "none";
  tablaWrap.style.display = hidden ? "block" : "none";
});

btnEjemplo.addEventListener("click", () => {
  capitalInput.value = 200000;
  tasaInput.value = 80;
  aniosInput.value = 2;
  frecuenciaSelect.value = 12;
  aporteMensualInput.value = 50000;
  form.requestSubmit();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const capitalInicial = clampNumber(Number(capitalInput.value));
  const tasaAnualPct = clampNumber(Number(tasaInput.value));
  const anios = clampNumber(Number(aniosInput.value));
  const n = clampNumber(Number(frecuenciaSelect.value));
  const aporteMensual = Math.max(0, clampNumber(Number(aporteMensualInput.value)));

  // Validación simple
  if (capitalInicial <= 0 || tasaAnualPct < 0 || anios <= 0 || n <= 0) {
    invertidoEl.textContent = "—";
    montoFinalEl.textContent = "—";
    gananciaEl.textContent = "Revisá los valores";
    destroyCharts();
    tbodyTabla.innerHTML = "";
    return;
  }

  const result = simular({ capitalInicial, tasaAnualPct, anios, n, aporteMensual });

  invertidoEl.textContent = formatARS(result.invertido);
  montoFinalEl.textContent = formatARS(result.montoFinal);
  gananciaEl.textContent = formatARS(result.ganancia);

  renderCharts(result);
  renderTable(result.rows);
});
