import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { localDayKey, shortDayLabel } from "../utils/dates";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

const chartOptions = {
  responsive: true,
  scales: {
    x: {
      ticks: {
        autoSkip: true,
        maxTicksLimit: 12,
        maxRotation: 45,
        minRotation: 0,
      },
    },
    y: {
      beginAtZero: false,
    },
  },
  plugins: {
    legend: { display: true },
    tooltip: {
      mode: "index",
      intersect: false,
    },
  },
};

function calculatePlByDayOfWeek(tradeList) {
  const result = [0, 0, 0, 0, 0]; // Mon to Fri
  tradeList.forEach((trade) => {
    const dayIndex = new Date(trade.open_time).getDay();
    if (dayIndex >= 1 && dayIndex <= 5) {
      result[dayIndex - 1] += parseFloat(trade.realized_pnl || 0);
    }
  });
  return result;
}

// Aggregate trades per trading day for the clickable daily chart.
function aggregateByDay(trades) {
  const byDay = new Map();
  trades.forEach((t) => {
    const key = localDayKey(t.open_time);
    byDay.set(key, (byDay.get(key) || 0) + (parseFloat(t.realized_pnl) || 0));
  });
  return [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

export default function Dashboard({ trades, analytics, onDayClick }) {
  const sortedForCharts = [...trades].sort(
    (a, b) => new Date(a.open_time) - new Date(b.open_time),
  );

  const labels = sortedForCharts.map((t) =>
    new Date(t.open_time).toLocaleDateString(),
  );

  const cumulative = sortedForCharts.reduce((acc, t, i) => {
    const prev = i > 0 ? acc[i - 1] : 400;
    acc.push(prev + (parseFloat(t.realized_pnl) || 0));
    return acc;
  }, []);

  const lineData = {
    labels,
    datasets: [
      {
        label: "Cumulative P&L",
        data: cumulative,
        borderColor: "#3b82f6",
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 6,
        pointHoverBorderWidth: 2,
        tension: 0.15,
        fill: false,
      },
    ],
  };

  // Daily P&L aggregated by day — click a bar to open that day's view
  const dayEntries = aggregateByDay(trades);
  const dayLabels = dayEntries.map(([key]) => shortDayLabel(key));
  const dayValues = dayEntries.map(([, pnl]) => pnl);

  const barData = {
    labels: dayLabels,
    datasets: [
      {
        label: "Daily P&L",
        data: dayValues,
        backgroundColor: dayValues.map((v) => (v >= 0 ? "#10b981" : "#ef4444")),
      },
    ],
  };

  const barOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: { display: false },
      tooltip: {
        callbacks: {
          afterLabel: () => "Click to open this day",
        },
      },
    },
    onClick: (event, elements) => {
      if (elements.length > 0 && onDayClick) {
        onDayClick(dayEntries[elements[0].index][0]);
      }
    },
    onHover: (event, elements) => {
      event.native.target.style.cursor = elements.length ? "pointer" : "default";
    },
  };

  return (
    <div>
      {/* Cumulative + Daily */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 30,
        }}
      >
        <div style={{ height: 320 }}>
          <h3>Cumulative P&amp;L</h3>
          <Line data={lineData} options={chartOptions} />
        </div>
        <div style={{ height: 320 }}>
          <h3>
            Daily P&amp;L{" "}
            <span style={{ fontSize: 12, fontWeight: 400, color: "#666" }}>
              (click a bar to open the day)
            </span>
          </h3>
          <Bar data={barData} options={barOptions} />
        </div>
      </div>

      {/* P&L by Hour + Day of Week */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 30,
        }}
      >
        <div>
          <h3>P&amp;L by Hour (07:00 – 17:00)</h3>
          <Bar
            data={{
              labels: Object.keys(analytics.plByHour),
              datasets: [
                {
                  label: "P&L",
                  data: Object.values(analytics.plByHour),
                  backgroundColor: Object.values(analytics.plByHour).map((v) =>
                    v >= 0 ? "#10b981" : "#ef4444",
                  ),
                },
              ],
            }}
            options={{
              responsive: true,
              plugins: { legend: { display: false } },
            }}
          />
        </div>
        <div>
          <h3>P&amp;L by Day of Week</h3>
          <Bar
            data={{
              labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
              datasets: [
                {
                  label: "P&L",
                  data: calculatePlByDayOfWeek(trades),
                  backgroundColor: "#3b82f6",
                },
              ],
            }}
            options={{
              responsive: true,
              plugins: { legend: { display: false } },
            }}
          />
        </div>
      </div>

      {/* Analytics */}
      <div
        style={{
          marginBottom: 30,
          padding: 20,
          background: "#f8f9fa",
          borderRadius: 8,
          textAlign: "center",
        }}
      >
        <h3 style={{ marginTop: 0 }}>Analytics</h3>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 24,
            justifyContent: "center",
            marginBottom: 16,
          }}
        >
          <div>
            <strong>Overall P&amp;L:</strong>{" "}
            {(
              analytics.plByDirection.buy + analytics.plByDirection.sell
            ).toFixed(2)}
          </div>
          <div>
            <strong>Overall Win Rate:</strong> {analytics.winRate}%
          </div>
          <div>
            <strong>Buy Win Rate:</strong> {analytics.buyWinRate}%
          </div>
          <div>
            <strong>Sell Win Rate:</strong> {analytics.sellWinRate}%
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 24,
            justifyContent: "center",
          }}
        >
          <div>
            <strong>Avg Win:</strong> {analytics.avgWin} &nbsp;&nbsp;
            <strong>Avg Loss:</strong> {analytics.avgLoss}
          </div>
          <div>
            <strong>Buy P&amp;L:</strong> {analytics.plByDirection.buy}{" "}
            &nbsp;&nbsp;
            <strong>Sell P&amp;L:</strong> {analytics.plByDirection.sell}
          </div>
        </div>

        <div
          style={{
            marginTop: 16,
            fontSize: 12,
            color: "#666",
            textAlign: "center",
          }}
        >
          Win rates exclude trades with |P&amp;L| &lt; £10 (break-evens / small
          noise ignored)
        </div>
      </div>
    </div>
  );
}
