import {
  addDaysToIso,
  DAILY_PERIOD_TASKS,
  DAY_TASKS,
  EQUIPMENT_LIST,
  getFarmDayNumber,
  loadBatchChecklists,
  PREP_TASKS,
  saveBatchChecklists,
  type BatchChecklistState,
} from "@/lib/farmPlanData";
import { UI_STRINGS, type Lang } from "@/lib/i18n";
import { AlertTriangle, CalendarDays, CheckSquare, ClipboardList, Plus } from "lucide-react";
import { useEffect, useState } from "react";

export type PlanBatchChoice = {
  id: number;
  batchId: string;
  name: string;
  chickArrivalDate?: string;
};

export function ManagementPlanPage({
  lang,
  batches,
  selectedBatch,
  onBatchChange,
  onLogDaily,
}: {
  lang: Lang;
  batches: PlanBatchChoice[];
  selectedBatch: string;
  onBatchChange: (id: string) => void;
  onLogDaily: (date?: string) => void;
}) {
  const s = UI_STRINGS[lang];
  const activeBatchObj = batches.find(b => b.batchId === selectedBatch);
  const startIso = activeBatchObj?.chickArrivalDate ?? "";
  const rawFarmDay = startIso ? getFarmDayNumber(startIso) : null;
  const clampedToday = rawFarmDay ? Math.max(1, Math.min(35, rawFarmDay)) : 1;

  const [selectedDay, setSelectedDay] = useState<number>(clampedToday);
  const [checklists, setChecklists] = useState<BatchChecklistState>(() =>
    loadBatchChecklists(selectedBatch),
  );

  useEffect(() => {
    setChecklists(loadBatchChecklists(selectedBatch));
  }, [selectedBatch]);

  useEffect(() => {
    setSelectedDay(clampedToday);
  }, [clampedToday, selectedBatch]);

  const updateChecklist = (updater: (prev: BatchChecklistState) => BatchChecklistState) => {
    setChecklists(prev => {
      const next = updater(prev);
      saveBatchChecklists(selectedBatch, next);
      return next;
    });
  };

  const togglePeriodTask = (day: number, period: string) => {
    const key = `${day}-${period}`;
    updateChecklist(prev => ({
      ...prev,
      tasks: { ...prev.tasks, [key]: !prev.tasks[key] },
    }));
  };

  const togglePrep = (index: number) => {
    updateChecklist(prev => ({
      ...prev,
      prep: { ...prev.prep, [index]: !prev.prep[index] },
    }));
  };

  const toggleEquipment = (index: number) => {
    updateChecklist(prev => ({
      ...prev,
      equipment: { ...prev.equipment, [index]: !prev.equipment[index] },
    }));
  };

  const completedToday = DAILY_PERIOD_TASKS.filter(
    item => checklists.tasks[`${selectedDay}-${item.period}`],
  ).length;
  const selectedDayDate = startIso ? addDaysToIso(startIso, selectedDay - 1) : "";
  const dayAdvice = DAY_TASKS[selectedDay - 1] ?? DAY_TASKS[0];

  const formatNum = (n: number) =>
    new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(n);

  const formatIso = (iso: string) => {
    if (!iso) return "";
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
  };

  return (
    <section className="page-content">
      <div className="page-heading dashboard-heading">
        <div>
          <p className="eyebrow">{s.planEyebrow}</p>
          <h1>{s.planTitle}</h1>
          <p className="page-subtitle">{s.planSubtitle}</p>
        </div>
        <div className="heading-controls">
          {batches.length > 0 && (
            <label className="batch-picker">
              <span>{s.activeBatch}</span>
              <select value={selectedBatch} onChange={e => onBatchChange(e.target.value)}>
                {batches.map(b => (
                  <option key={b.id} value={b.batchId}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="button button-primary" onClick={() => onLogDaily(selectedDayDate || undefined)}>
            <Plus size={17} /> {s.openDailyLog}
          </button>
        </div>
      </div>

      <div className="caution-banner">
        <AlertTriangle size={18} />
        <div>
          <div>{s.dayHint}</div>
          {batches.length === 0 && (
            <div style={{ marginTop: 4, fontWeight: 600 }}>{s.noBatchForPlan}</div>
          )}
        </div>
      </div>

      <div className="plan-top-grid">
        <section className="panel summary-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{s.dailyChecklistTitle}</p>
              <h2>
                {s.dayWord} {formatNum(selectedDay)}
                {selectedDayDate ? ` · ${formatIso(selectedDayDate)}` : ""}
              </h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {rawFarmDay !== null && (
                <span className="batch-badge">
                  <span className="status-dot" />
                  {rawFarmDay >= 1
                    ? `${s.farmDayBadge} ${formatNum(rawFarmDay)} / ${formatNum(35)}`
                    : `${s.beforeArrival} ${formatNum(Math.abs(rawFarmDay - 1))} ${s.daysUnit}`}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--slate-600)" }}>
            <span>
              {formatNum(completedToday)} / {formatNum(DAILY_PERIOD_TASKS.length)} {s.completedOf}
            </span>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span>{s.dayWord}:</span>
              <select
                value={selectedDay}
                onChange={e => setSelectedDay(Number(e.target.value))}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: "2px 8px",
                  background: "var(--paper)",
                  fontSize: 12,
                }}
              >
                {Array.from({ length: 35 }, (_, idx) => idx + 1).map(d => (
                  <option key={d} value={d}>
                    {s.dayWord} {formatNum(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="plan-progress-bar">
            <span style={{ width: `${(completedToday / DAILY_PERIOD_TASKS.length) * 100}%` }} />
          </div>

          <div className="checklist-list">
            {DAILY_PERIOD_TASKS.map(item => {
              const checked = Boolean(checklists.tasks[`${selectedDay}-${item.period}`]);
              return (
                <label
                  key={item.period}
                  className={`checklist-item${checked ? " is-done" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePeriodTask(selectedDay, item.period)}
                  />
                  <div className="checklist-item-body">
                    <div className="checklist-period-pill">{s[item.period]}</div>
                    <div>
                      <span>{item.text[lang]}</span>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <div className="plan-side-stack">
          <section className="panel receivable-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">{s.dayAdviceLabel}</p>
                <h2>
                  {s.dayWord} {formatNum(selectedDay)}
                </h2>
              </div>
              <div className="panel-icon">
                <CalendarDays size={18} />
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: "var(--slate-800)" }}>
              {dayAdvice[lang]}
            </p>
          </section>

          <section className="panel summary-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">DAY 1</p>
                <h2>{s.cropTitle}</h2>
              </div>
              <div className="panel-icon">
                <ClipboardList size={18} />
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: "var(--slate-600)" }}>
              {s.cropInfo}
            </p>
          </section>
        </div>
      </div>

      <section className="panel summary-panel" style={{ marginTop: 18 }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{s.planEyebrow}</p>
            <h2>{s.calendarGridTitle}</h2>
          </div>
          <div className="panel-icon">
            <CalendarDays size={18} />
          </div>
        </div>
        <div className="calendar-grid">
          {DAY_TASKS.map((task, idx) => {
            const day = idx + 1;
            const dayDate = startIso ? addDaysToIso(startIso, idx) : "";
            const isToday = rawFarmDay === day;
            const isSelected = selectedDay === day;
            return (
              <article
                key={day}
                className={`calendar-day-card${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`}
              >
                <div className="calendar-day-head">
                  <strong>
                    {s.dayWord} {formatNum(day)}
                  </strong>
                  {isToday && <span className="day-badge">{s.todayBadge}</span>}
                </div>
                {dayDate && <div className="calendar-day-date">{formatIso(dayDate)}</div>}
                <p className="calendar-day-text">{task[lang]}</p>
                <div className="calendar-day-actions">
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => {
                      setSelectedDay(day);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {s.selectDayBtn}
                  </button>
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => onLogDaily(dayDate || undefined)}
                  >
                    {s.logThisDayBtn}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <div className="prep-columns">
        <section className="panel summary-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PRE-ARRIVAL</p>
              <h2>{s.prepTitle}</h2>
            </div>
            <div className="panel-icon">
              <CheckSquare size={18} />
            </div>
          </div>
          <div className="checklist-list">
            {PREP_TASKS.map((item, idx) => {
              const checked = Boolean(checklists.prep[idx]);
              return (
                <label key={idx} className={`checklist-item${checked ? " is-done" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePrep(idx)}
                  />
                  <div className="checklist-item-body">
                    <span>{item[lang]}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <section className="panel summary-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">SHED GEAR</p>
              <h2>{s.equipmentTitle}</h2>
            </div>
            <div className="panel-icon">
              <CheckSquare size={18} />
            </div>
          </div>
          <div className="checklist-list">
            {EQUIPMENT_LIST.map((item, idx) => {
              const checked = Boolean(checklists.equipment[idx]);
              return (
                <label key={idx} className={`checklist-item${checked ? " is-done" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleEquipment(idx)}
                  />
                  <div className="checklist-item-body">
                    <span>{item[lang]}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </section>
  );
}
