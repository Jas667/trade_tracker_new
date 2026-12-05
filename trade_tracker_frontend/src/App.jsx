import { useState, useEffect, useCallback } from "react";
import Dashboard from "./components/Dashboard";
import TradesPage from "./components/TradesPage";
import DayView from "./components/DayView";
import TradeDetailModal from "./components/TradeDetailModal";
import ManageTagsModal from "./components/ManageTagsModal";
import PasteModal from "./components/PasteModal";
import { loadTrades, loadTags, loadAnalytics } from "./api";
import { todayKey, localDayKey } from "./utils/dates";

const TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "trades", label: "Trades" },
  { id: "days", label: "Day View" },
];

function App() {
  const [tab, setTab] = useState("dashboard");
  const [trades, setTrades] = useState([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedFilterTags, setSelectedFilterTags] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [analytics, setAnalytics] = useState({
    plByHour: {},
    plByDirection: { buy: 0, sell: 0 },
    winRate: 0,
    buyWinRate: 0,
    sellWinRate: 0,
    avgWin: 0,
    avgLoss: 0,
  });
  const [selectedTrade, setSelectedTrade] = useState(null);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [showTagsModal, setShowTagsModal] = useState(false);
  const [dayDate, setDayDate] = useState(() => todayKey());

  const filters = { from, to, tags: selectedFilterTags };

  const fetchTrades = useCallback(
    () => loadTrades(filters).then((data) => setTrades(data)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [from, to, selectedFilterTags],
  );

  const fetchTags = useCallback(
    () => loadTags().then((data) => setAllTags(data)),
    [],
  );

  const fetchAnalytics = useCallback(
    () => loadAnalytics(filters).then((data) => setAnalytics(data)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [from, to, selectedFilterTags],
  );

  const refreshAll = () => {
    fetchTrades();
    fetchAnalytics();
    fetchTags();
  };

  useEffect(() => {
    fetchTrades();
    fetchAnalytics();
  }, [fetchTrades, fetchAnalytics]);

  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  const toggleFilterTag = (name) => {
    setSelectedFilterTags((prev) =>
      prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name],
    );
  };

  const openDay = (dateKey) => {
    setDayDate(dateKey);
    setTab("days");
  };

  const openTradeDay = (openTime) => {
    openDay(localDayKey(openTime));
    setSelectedTrade(null);
  };

  return (
    <div style={{ padding: 20, fontFamily: "system-ui" }}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 24,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <h1 style={{ margin: 0 }}>Trade Tracker</h1>
        <nav style={{ display: "flex", gap: 4 }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: "8px 16px",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 14,
                fontWeight: tab === t.id ? 600 : 400,
                background: tab === t.id ? "#3b82f6" : "#eee",
                color: tab === t.id ? "white" : "#333",
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Toolbar: date range + tags (not needed on Day View) */}
      {tab !== "days" && (
        <>
          <div
            style={{
              marginBottom: 20,
              display: "flex",
              gap: 12,
              alignItems: "center",
            }}
          >
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
            {(from || to) && (
              <button
                onClick={() => {
                  setFrom("");
                  setTo("");
                }}
                style={{ fontSize: 12 }}
              >
                Clear Dates
              </button>
            )}
            <button onClick={refreshAll}>Apply</button>
            <button
              onClick={() => setShowPasteModal(true)}
              style={{ background: "#10b981", color: "white" }}
            >
              Paste Trades from Statement
            </button>
          </div>

          <div
            style={{
              marginBottom: 20,
              display: "flex",
              gap: 12,
              alignItems: "center",
            }}
          >
            <button onClick={() => setShowTagsModal(true)}>Manage Tags</button>

            {Array.isArray(allTags) && allTags.length > 0 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {allTags.map((tag) => {
                  const isSelected = selectedFilterTags.includes(tag.name);
                  return (
                    <span
                      key={tag.id}
                      onClick={() => toggleFilterTag(tag.name)}
                      style={{
                        background: isSelected ? "#3b82f6" : "#eee",
                        color: isSelected ? "white" : "black",
                        padding: "4px 10px",
                        borderRadius: 12,
                        cursor: "pointer",
                        fontSize: 13,
                      }}
                    >
                      {tag.name}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {tab === "dashboard" && (
        <Dashboard
          trades={trades}
          analytics={analytics}
          onDayClick={openDay}
        />
      )}

      {tab === "trades" && (
        <TradesPage
          trades={trades}
          onOpenTrade={setSelectedTrade}
          onTradesChanged={refreshAll}
        />
      )}

      {tab === "days" && (
        <DayView
          date={dayDate}
          onDateChange={setDayDate}
          onOpenTrade={setSelectedTrade}
        />
      )}

      {/* Trade Detail Modal */}
      {selectedTrade && (
        <TradeDetailModal
          trade={selectedTrade}
          allTags={allTags}
          onClose={() => setSelectedTrade(null)}
          onUpdate={setSelectedTrade}
          onListChanged={() => {
            fetchTrades();
            fetchAnalytics();
          }}
          onTagsChanged={fetchTags}
          onOpenDay={openTradeDay}
          onDeleted={() => {
            setSelectedTrade(null);
            fetchTrades();
            fetchAnalytics();
          }}
        />
      )}

      {/* Tags Management Modal */}
      {showTagsModal && (
        <ManageTagsModal
          allTags={allTags}
          onClose={() => setShowTagsModal(false)}
          onTagsChanged={fetchTags}
        />
      )}

      {/* Paste Modal */}
      {showPasteModal && (
        <PasteModal
          onClose={() => setShowPasteModal(false)}
          onImported={() => {
            setShowPasteModal(false);
            refreshAll();
          }}
        />
      )}
    </div>
  );
}

export default App;
