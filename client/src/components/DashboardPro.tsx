import { computeBatchInsights, type InsightAlertKind } from "@/lib/insights";
import { translateOption, UI_STRINGS, type Lang } from "@/lib/i18n";
import type { FarmRecord, RecordType } from "@shared/farmRecords";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeDollarSign,
  CalendarDays,
  ClipboardList,
  Egg,
  HeartPulse,
  Info,
  Layers3,
  Pill,
  Receipt,
  Scale,
  ShoppingCart,
  TrendingUp,
  Wheat,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type BatchChoiceLite = {
  id: number;
  batchId: string;
  name: string;
  chickArrivalDate?: string;
};

type View = "dashboard" | "calendar" | "guide" | RecordType;

const nf = (lang: Lang, digits = 0) =>
  new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-BD", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const money = (lang: Lang, value: number) => `৳${nf(lang, 2).format(value)}`;
const whole = (lang: Lang, value: number) => nf(lang).format(Math.round(value));

const ALERT_ICONS: Record<InsightAlertKind, LucideIcon> = {
  due: BadgeDollarSign,
  outstanding: Receipt,
  withdrawal: Pill,
  feedLow: Wheat,
  logMissing: ClipboardList,
  mortality: Activity,
};

const ALERT_TONES: Record<string, string> = {
  due: "alert-amber",
  outstanding: "alert-amber",
  withdrawal: "alert-rose",
  feedLow: "alert-amber",
  logMissing: "alert-blue",
  mortality: "alert-rose",
};

const PIE_COLORS = ["#c9824a", "#3d765a", "#45778b", "#a65c54", "#7c6a9c", "#9a8f7a"];

function Sparkline({
  data,
  stroke,
  fill,
  height = 44,
}: {
  data: number[];
  stroke: string;
  fill: string;
  height?: number;
}) {
  if (data.length < 2) {
    return (
      <svg viewBox="0 0 100 32" className="sparkline" style={{ height }} aria-hidden="true">
        <line x1="4" y1="26" x2="96" y2="26" stroke={stroke} strokeWidth="1.5" strokeDasharray="3 4" opacity="0.5" />
      </svg>
    );
  }
  const chart = data.map((value, i) => ({ i, v: value }));
  return (
    <div className="sparkline" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chart} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
          <Area
            type="monotone"
            dataKey="v"
            stroke={stroke}
            strokeWidth={2}
            fill={fill}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function DayRing({ percent, label }: { percent: number; label: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const filled = (Math.min(100, Math.max(0, percent)) / 100) * c;
  return (
    <div className="day-ring" role="img" aria-label={label}>
      <svg viewBox="0 0 76 76" width="76" height="76">
        <circle cx="38" cy="38" r={r} className="day-ring-track" />
        <circle
          cx="38"
          cy="38"
          r={r}
          className="day-ring-value"
          strokeDasharray={`${filled} ${c - filled}`}
          transform="rotate(-90 38 38)"
        />
      </svg>
      <span className="day-ring-label">{label}</span>
    </div>
  );
}

export function DashboardPro({
  lang,
  records,
  batches,
  selectedBatch,
  onBatchChange,
  onAdd,
  onNavigate,
}: {
  lang: Lang;
  records: FarmRecord[];
  batches: BatchChoiceLite[];
  selectedBatch: string;
  onBatchChange: (id: string) => void;
  onAdd: (type: RecordType) => void;
  onNavigate: (view: View) => void;
}) {
  const s = UI_STRINGS[lang];
  const d = useMemo(
    () => computeBatchInsights(records, selectedBatch),
    [records, selectedBatch],
  );

  const t = {
    day: lang === "bn" ? "দিন" : "Day",
    of: lang === "bn" ? "/" : "of",
    estLive: lang === "bn" ? "আনুমানিক জীবিত পাখি" : "Est. live birds",
    estLiveNote: lang === "bn" ? "রেকর্ড থেকে অনুমান" : "Estimated from records",
    mortalityRate: lang === "bn" ? "মৃত্যুহার" : "Mortality rate",
    feedPerBird: lang === "bn" ? "পাখি প্রতি খাদ্য" : "Feed per bird",
    fcr: lang === "bn" ? "বিক্রিভিত্তিক এফসিআর অনুমান" : "Estimated FCR from sales",
    latestWeight: lang === "bn" ? "সর্বশেষ গড় ওজন" : "Latest avg weight",
    perBird: lang === "bn" ? "/ পাখি" : "/ bird",
    atAge: lang === "bn" ? "বয়সে" : "at age",
    adg: lang === "bn" ? "দৈনিক বৃদ্ধি" : "Daily gain",
    noWeightYet: lang === "bn" ? "এখনও ওজন রেকর্ড নেই" : "No weight samples yet",
    noFcr: lang === "bn" ? "বিক্রির পর হিসাব হবে" : "Available after sales are recorded",
    weightChart: lang === "bn" ? "ওজন বৃদ্ধি" : "Weight growth",
    weightChartSub: lang === "bn" ? "নমুনার গড় ওজন (কেজি/পাখি)" : "Sample average weight (kg/bird)",
    feedChart: lang === "bn" ? "দৈনিক খাদ্য ও মৃত্যু" : "Daily feed & deaths",
    feedChartSub: lang === "bn" ? "দৈনিক লগ অনুযায়ী" : "From the daily flock log",
    expenseMix: lang === "bn" ? "খরচের ধরন" : "Expense mix",
    alerts: lang === "bn" ? "মনোযোগ দরকার" : "Needs attention",
    allClear: lang === "bn" ? "সব ঠিক আছে — কোনো সতর্কতা নেই।" : "All clear — nothing needs attention right now.",
    activity: lang === "bn" ? "সাম্প্রতিক কাজ" : "Recent activity",
    quickActions: lang === "bn" ? "দ্রুত কাজ" : "Quick actions",
    cycle: lang === "bn" ? "চক্র" : "cycle",
    noData: lang === "bn" ? "এখনও তথ্য নেই" : "No data yet",
    ageDays: lang === "bn" ? "বয়স (দিন)" : "Age (days)",
    feedKg: lang === "bn" ? "খাদ্য (কেজি)" : "Feed (kg)",
    deathsLabel: lang === "bn" ? "মৃত্যু" : "Deaths",
  };

  const alertText = (kind: InsightAlertKind, value: number, meta?: string) => {
    switch (kind) {
      case "due":
        return { title: s.buyerAmountDue, body: money(lang, value) };
      case "outstanding":
        return {
          title: lang === "bn" ? "বকেয়া খরচ" : "Outstanding expenses",
          body: money(lang, value),
        };
      case "withdrawal":
        return {
          title: lang === "bn" ? "চলমান ওষুধ বিরতি" : "Active medicine withdrawal",
          body: meta
            ? `${translateOption(meta, lang)} · ${whole(lang, value)}`
            : whole(lang, value),
        };
      case "feedLow":
        return {
          title: lang === "bn" ? "খামারে কম খাদ্য মজুত" : "Low farm feed stock",
          body: `${nf(lang, 1).format(value)} kg`,
        };
      case "logMissing":
        return {
          title: lang === "bn" ? "আজকের দৈনিক লগ নেই" : "Today's daily log is missing",
          body: `${t.day} ${whole(lang, value)}`,
        };
      case "mortality":
        return {
          title: lang === "bn" ? "আজ অস্বাভাবিক মৃত্যু" : "Unusual deaths recorded",
          body: whole(lang, value),
        };
    }
  };

  const kpis = [
    {
      label: t.estLive,
      value: d.liveEstimate === null ? "—" : whole(lang, d.liveEstimate),
      note: `${s.startingFlock}: ${whole(lang, d.placed)} · ${s.birdsSold}: ${whole(lang, d.soldBirds)}`,
      icon: Layers3,
      tone: "copper",
      spark: d.closingSeries,
      stroke: "#9d5f35",
      fill: "rgba(201,130,74,.18)",
    },
    {
      label: t.mortalityRate,
      value: d.mortalityRate === null ? "—" : `${nf(lang, 1).format(d.mortalityRate)}%`,
      note: `${s.recordedDeaths}: ${whole(lang, d.deaths)} · ${s.recordedCulls}: ${whole(lang, d.culls)}`,
      icon: Activity,
      tone: "rose",
      spark: d.deathsSeries,
      stroke: "#a65c54",
      fill: "rgba(166,92,84,.16)",
    },
    {
      label: t.fcr,
      value: d.fcr === null ? "—" : nf(lang, 2).format(d.fcr),
      note:
        d.fcr === null
          ? t.noFcr
          : `${t.feedPerBird}: ${d.feedPerBirdKg === null ? "—" : `${nf(lang, 2).format(d.feedPerBirdKg)} kg`}`,
      icon: Wheat,
      tone: "green",
      spark: d.dailySeries.map(p => p.feed),
      stroke: "#3d765a",
      fill: "rgba(61,118,90,.16)",
    },
    {
      label: t.latestWeight,
      value:
        d.latestWeight === null
          ? "—"
          : `${nf(lang, 3).format(d.latestWeight.avg)} kg`,
      note:
        d.latestWeight === null
          ? t.noWeightYet
          : `${d.latestWeight.age === null ? d.latestWeight.date : `${t.atAge} ${whole(lang, d.latestWeight.age)} ${t.day}`}${d.adgKgPerDay !== null ? ` · ${t.adg}: ${nf(lang, 3).format(d.adgKgPerDay)} kg` : ""}`,
      icon: Scale,
      tone: "blue",
      spark: d.weightSeries.map(p => p.avg),
      stroke: "#45778b",
      fill: "rgba(69,119,139,.16)",
    },
  ];

  const weightData = d.weightSeries.map(p => ({ date: p.date, avg: p.avg }));
  const feedData = d.dailySeries.slice(-14).map(p => ({
    label: p.age !== null ? p.age : p.date.slice(5),
    feed: Math.round(p.feed * 10) / 10,
    deaths: p.deaths,
  }));
  const pieData = d.expenseBreakdown;

  const activityTitle = (record: FarmRecord) => {
    const data = record.data;
    switch (record.recordType) {
      case "dailyLog":
        return `${s.quickCheck} · ${whole(lang, numOf(data.closingLiveBirds))}`;
      case "feedStock":
        return `${translateOption(String(data.transactionType ?? ""), lang)} · ${String(data.feedType ?? "")}`;
      case "expense":
        return `${translateOption(String(data.category ?? ""), lang)} · ${money(lang, numOf(data.totalAmount))}`;
      case "mortality":
        return `${translateOption(String(data.event ?? ""), lang)} · ${whole(lang, numOf(data.numberOfBirds))}`;
      case "health":
        return `${translateOption(String(data.recordType ?? ""), lang)} · ${String(data.treatment ?? "")}`;
      case "weightSample":
        return `${t.latestWeight} · ${nf(lang, 3).format(numOf(data.averageWeightKg))} kg`;
      case "sale":
        return `${s.quickSale} · ${money(lang, numOf(data.netAmount))}`;
      case "asset":
        return `${String(data.item ?? "")} · ${money(lang, numOf(data.totalCostTaka))}`;
      case "batch":
        return `${s.addBatch} · ${String(data.batchId ?? "")}`;
      default:
        return String(data.categoryName ?? "");
    }
  };

  const dayLabel =
    d.currentDay === null
      ? "—"
      : `${t.day} ${whole(lang, Math.max(d.currentDay, 0))}`;

  return (
    <section className="page-content dash-pro">
      <div className="hero-card">
        <div className="hero-main">
          <p className="eyebrow">{s.flockOverview}</p>
          <h1>{s.farmLedger}</h1>
          <p className="page-subtitle">{s.dashboardSubtitle}</p>
          <div className="hero-batch-row">
            <label className="batch-picker hero-picker">
              <span>{s.activeBatch}</span>
              <select
                value={selectedBatch}
                onChange={event => onBatchChange(event.target.value)}
              >
                {batches.map(batch => (
                  <option key={batch.id} value={batch.batchId}>
                    {batch.name}
                  </option>
                ))}
              </select>
            </label>
            <span className="batch-badge">
              <span className="status-dot" /> {s.activeRecord}
            </span>
          </div>
        </div>
        <div className="hero-side">
          <DayRing percent={d.cyclePercent} label={dayLabel} />
          <div className="hero-side-text">
            <strong>
              {d.currentDay === null
                ? "—"
                : `${whole(lang, Math.max(Math.min(d.currentDay, 35), 0))} / 35 ${t.cycle}`}
            </strong>
            <small>{String(d.batchRecord?.data.farmShed ?? selectedBatch)}</small>
            <button className="button button-primary hero-cta" onClick={() => onAdd("dailyLog")}>
              <ClipboardList size={16} /> {s.dailyEntry}
            </button>
          </div>
        </div>
      </div>

      <div className="metric-grid pro-kpis">
        {kpis.map(kpi => {
          const Icon = kpi.icon;
          return (
            <article key={kpi.label} className={`metric-card pro tone-${kpi.tone}`}>
              <div className="metric-top">
                <span>{kpi.label}</span>
                <span className="metric-icon">
                  <Icon size={17} />
                </span>
              </div>
              <strong>{kpi.value}</strong>
              <small>{kpi.note}</small>
              <Sparkline data={kpi.spark} stroke={kpi.stroke} fill={kpi.fill} />
            </article>
          );
        })}
      </div>

      <div className="dash-grid-main">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{t.weightChart}</p>
              <h2>{t.weightChartSub}</h2>
            </div>
            <span className="panel-icon tone-blue-icon">
              <TrendingUp size={18} />
            </span>
          </div>
          {weightData.length >= 2 ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart data={weightData} margin={{ top: 8, right: 10, bottom: 0, left: -6 }}>
                  <defs>
                    <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#45778b" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#45778b" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--slate-500)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--slate-500)" }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                  <Tooltip
                    formatter={(value: number) => [`${nf(lang, 3).format(value)} kg`, t.latestWeight]}
                    labelFormatter={(value: number | string) => String(value)}
                    contentStyle={{ borderRadius: 10, border: "1px solid var(--border)", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="avg" stroke="#45778b" strokeWidth={2.5} fill="url(#weightFill)" dot={{ r: 3.5, fill: "#45778b" }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              <Scale size={22} />
              <p>{t.noWeightYet}</p>
              <button className="button button-secondary" onClick={() => onAdd("weightSample")}>
                <Scale size={15} /> {lang === "bn" ? "ওজন যোগ করুন" : "Add weight sample"}
              </button>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{s.cashReceivables}</p>
              <h2>{s.salesPosition}</h2>
            </div>
            <span className="panel-icon tone-blue-icon">
              <Receipt size={18} />
            </span>
          </div>
          <div className="receivable-primary pro">
            <span>{s.cashReceived}</span>
            <strong>{money(lang, d.cashReceived)}</strong>
          </div>
          <div className="money-rows">
            <div className="money-row">
              <span>{s.salesGrossValue}</span>
              <strong>{money(lang, d.gross)}</strong>
            </div>
            <div className="money-row">
              <span>{s.recordedExpenses}</span>
              <strong>{money(lang, d.expenses)}</strong>
            </div>
            <div className="money-row">
              <span>{s.buyerAmountDue}</span>
              <strong className={d.amountDue > 0 ? "text-warn" : ""}>{money(lang, d.amountDue)}</strong>
            </div>
          </div>
          <div className="result-strip pro">
            <div>
              <span>{s.simpleResult}</span>
              <small>{s.simpleResultSub}</small>
            </div>
            <strong className={d.simpleResult < 0 ? "text-danger" : ""}>
              {money(lang, d.simpleResult)}
            </strong>
          </div>
          <p className="accounting-note">{s.accountingNote}</p>
        </section>
      </div>

      <div className="dash-grid-main">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{t.feedChart}</p>
              <h2>{t.feedChartSub}</h2>
            </div>
            <span className="panel-icon tone-green-icon">
              <Wheat size={18} />
            </span>
          </div>
          {feedData.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={215}>
                <BarChart data={feedData} margin={{ top: 8, right: 10, bottom: 0, left: -14 }} barCategoryGap="28%">
                  <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--slate-500)" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="feed" tick={{ fontSize: 11, fill: "var(--slate-500)" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="deaths" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--slate-500)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, border: "1px solid var(--border)", fontSize: 12 }}
                    formatter={(value: number, name: string) => [
                      name === "feed" ? `${nf(lang, 1).format(value)} kg` : whole(lang, value),
                      name === "feed" ? t.feedKg : t.deathsLabel,
                    ]}
                  />
                  <Bar yAxisId="feed" dataKey="feed" fill="#3d765a" radius={[5, 5, 0, 0]} maxBarSize={34} />
                  <Bar yAxisId="deaths" dataKey="deaths" fill="#a65c54" radius={[5, 5, 0, 0]} maxBarSize={34} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              <Wheat size={22} />
              <p>{t.noData}</p>
            </div>
          )}
          <div className="chart-legend">
            <span>
              <i className="legend-dot" style={{ background: "#3d765a" }} /> {t.feedKg}
            </span>
            <span>
              <i className="legend-dot" style={{ background: "#a65c54" }} /> {t.deathsLabel}
            </span>
            <span className="chart-legend-total">
              {s.feedPurchased}: {nf(lang, 1).format(d.feedPurchasedKg)} kg
              {d.feedStockLatestKg !== null ? ` · ${nf(lang, 1).format(d.feedStockLatestKg)} kg` : ""}
            </span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{t.expenseMix}</p>
              <h2>{money(lang, d.expenses)}</h2>
            </div>
            <span className="panel-icon tone-copper-icon">
              <Receipt size={18} />
            </span>
          </div>
          {pieData.length ? (
            <>
              <div className="chart-box donut-box">
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {pieData.map((entry, i) => (
                        <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => [money(lang, value), translateOption(name, lang)]}
                      contentStyle={{ borderRadius: 10, border: "1px solid var(--border)", fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  <strong>{money(lang, d.expenses)}</strong>
                  <small>{s.recordedExpenses}</small>
                </div>
              </div>
              <div className="summary-table">
                {pieData.slice(0, 4).map((row, i) => (
                  <div className="summary-row" key={row.name}>
                    <span className="breakdown-label">
                      <i className="legend-dot" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      {translateOption(row.name, lang)}
                    </span>
                    <strong>{money(lang, row.value)}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="chart-empty">
              <Receipt size={22} />
              <p>{t.noData}</p>
            </div>
          )}
        </section>
      </div>

      <div className="dash-grid-main">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{t.alerts}</p>
              <h2>{t.alerts}</h2>
            </div>
            {d.alerts.length > 0 && <span className="alert-count">{whole(lang, d.alerts.length)}</span>}
          </div>
          {d.alerts.length ? (
            <div className="alert-list">
              {d.alerts.map(alert => {
                const Icon = ALERT_ICONS[alert.kind];
                const copy = alertText(alert.kind, alert.value, alert.meta);
                return (
                  <button
                    key={alert.kind}
                    type="button"
                    className={`alert-item ${ALERT_TONES[alert.kind]}`}
                    onClick={() =>
                      onNavigate(
                        alert.kind === "due"
                          ? "sale"
                          : alert.kind === "outstanding"
                            ? "expense"
                            : alert.kind === "withdrawal"
                              ? "health"
                              : alert.kind === "feedLow"
                                ? "feedStock"
                                : alert.kind === "mortality"
                                  ? "mortality"
                                  : "dailyLog",
                      )
                    }
                  >
                    <span className="alert-icon">
                      <Icon size={16} />
                    </span>
                    <span className="alert-copy">
                      <strong>{copy.title}</strong>
                      <small>{copy.body}</small>
                    </span>
                    <ArrowRight size={15} className="alert-arrow" />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="all-clear">
              <Info size={16} /> {t.allClear}
            </p>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{t.activity}</p>
              <h2>{t.activity}</h2>
            </div>
            <span className="panel-icon tone-copper-icon">
              <Activity size={18} />
            </span>
          </div>
          {d.recentActivity.length ? (
            <div className="activity-list">
              {d.recentActivity.map(record => (
                <button
                  key={record.id}
                  type="button"
                  className="activity-item"
                  onClick={() => onNavigate(record.recordType)}
                >
                  <span className="activity-dot" data-type={record.recordType}>
                    {activityIcon(record.recordType)}
                  </span>
                  <span className="activity-copy">
                    <strong>{activityTitle(record)}</strong>
                    <small>{record.recordDate ?? "—"}</small>
                  </span>
                  <ArrowRight size={14} className="alert-arrow" />
                </button>
              ))}
            </div>
          ) : (
            <p className="all-clear">
              <Info size={16} /> {t.noData}
            </p>
          )}
        </section>
      </div>

      <div className="quick-action-bar" aria-label={t.quickActions}>
        <span className="quick-action-title">{t.quickActions}</span>
        <button className="quick-chip" onClick={() => onAdd("dailyLog")}>
          <ClipboardList size={15} /> {s.quickCheck}
        </button>
        <button className="quick-chip" onClick={() => onAdd("feedStock")}>
          <Wheat size={15} /> {lang === "bn" ? "খাদ্য এন্ট্রি" : "Feed entry"}
        </button>
        <button className="quick-chip" onClick={() => onAdd("expense")}>
          <Receipt size={15} /> {s.quickExpense}
        </button>
        <button className="quick-chip" onClick={() => onAdd("weightSample")}>
          <Scale size={15} /> {lang === "bn" ? "ওজন নমুনা" : "Weight sample"}
        </button>
        <button className="quick-chip" onClick={() => onAdd("sale")}>
          <ShoppingCart size={15} /> {s.quickSale}
        </button>
        <button className="quick-chip" onClick={() => onNavigate("calendar")}>
          <CalendarDays size={15} /> {s.calendarNav}
        </button>
      </div>

      <div className="notice-card">
        <div className="notice-icon">
          <Egg size={18} />
        </div>
        <div>
          <strong>{s.noticeTitle}</strong>
          <p>{s.noticeBody}</p>
        </div>
        <a
          href="#tracker-notes"
          onClick={event => {
            event.preventDefault();
            document.querySelector<HTMLButtonElement>("[data-guide-link]")?.click();
          }}
        >
          {s.readNotes} <span>→</span>
        </a>
      </div>
    </section>
  );
}

function numOf(value: unknown) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function activityIcon(type: RecordType) {
  switch (type) {
    case "dailyLog":
      return <ClipboardList size={14} />;
    case "feedStock":
      return <Wheat size={14} />;
    case "expense":
      return <Receipt size={14} />;
    case "mortality":
      return <Activity size={14} />;
    case "health":
      return <HeartPulse size={14} />;
    case "weightSample":
      return <Scale size={14} />;
    case "sale":
      return <ShoppingCart size={14} />;
    case "asset":
      return <Egg size={14} />;
    default:
      return <Layers3 size={14} />;
  }
}
