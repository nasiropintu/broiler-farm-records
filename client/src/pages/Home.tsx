import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  exportLocalRecordsJson,
  importLocalRecordsJson,
  isLocalLedgerMode,
  listLocalRecords,
  removeLocalRecord,
  saveLocalRecord,
} from "@/lib/localFarmRecords";
import { trpc } from "@/lib/trpc";
import {
  enrichFarmRecords,
  REGISTER_DEFINITIONS,
  type FarmRecord,
  type FarmRecordData,
  deriveRecordData,
  type FieldDefinition,
  type RecordType,
} from "@shared/farmRecords";
import {
  Activity,
  BookOpen,
  Boxes,
  Check,
  ClipboardList,
  Download,
  HeartPulse,
  Layers3,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Receipt,
  Scale,
  Search,
  ShoppingCart,
  Skull,
  Upload,
  Wheat,
  X,
  Gauge,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

type View = "dashboard" | "guide" | RecordType;
type RecordDraft = Record<string, string | number | boolean>;
type BatchChoice = { id: number; batchId: string; name: string };

const icons: Record<RecordType, LucideIcon> = {
  batch: Layers3,
  dailyLog: ClipboardList,
  feedStock: Wheat,
  expense: Receipt,
  mortality: Skull,
  health: HeartPulse,
  weightSample: Scale,
  sale: ShoppingCart,
  asset: Boxes,
};

const viewLabel = (view: View) => {
  if (view === "dashboard") return "Overview";
  if (view === "guide") return "Using this tracker";
  return REGISTER_DEFINITIONS[view].navLabel;
};

const today = () => new Date().toISOString().slice(0, 10);
const numericKeys = new Set([
  "chicksPlaced", "birdAgeDays", "openingLiveBirds", "deathsToday", "cullsToday", "closingLiveBirds",
  "feedUsedKg", "waterUsedL", "temperatureC", "quantityInKg", "quantityOutKg", "unitPricePerKg",
  "totalPurchaseValue", "closingStockKg", "quantity", "unitCostTaka", "totalAmount", "numberOfBirds",
  "withdrawalPeriodDays", "costTaka", "sampleSizeBirds", "totalSampleWeightKg", "averageWeightKg",
  "lowestWeightKg", "highestWeightKg", "birdsSold", "liveWeightSoldKg", "pricePerKgTaka", "grossSaleValue",
  "otherDeductionsTaka", "netAmount", "cashReceivedTaka", "amountDue", "unitPriceTaka", "totalCostTaka",
  "ageAtPlacementDays", "purchasePricePerChick", "transportTaka", "finalBirdsSold", "totalLiveWeightSoldKg",
]);
const moneyKeys = new Set([
  "purchasePricePerChick", "transportTaka", "unitPricePerKg", "totalPurchaseValue", "unitCostTaka", "totalAmount",
  "costTaka", "pricePerKgTaka", "grossSaleValue", "otherDeductionsTaka", "netAmount", "cashReceivedTaka",
  "amountDue", "unitPriceTaka", "totalCostTaka",
]);
const booleanLike = new Set(["paid"]);

function showValue(key: string, value: unknown, empty = "—") {
  if (value === undefined || value === null || value === "") return empty;
  if (booleanLike.has(key)) return value === true || value === "Yes" ? "Yes" : value === false || value === "No" ? "No" : String(value);
  if (numericKeys.has(key) && typeof value === "number" && Number.isFinite(value)) {
    const digits = moneyKeys.has(key) ? 2 : key.toLowerCase().includes("kg") ? 3 : 0;
    const formatted = new Intl.NumberFormat("en-BD", { maximumFractionDigits: digits }).format(value);
    return moneyKeys.has(key) ? `৳${formatted}` : formatted;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date);
  }
  return String(value);
}

function labelFor(type: RecordType, key: string) {
  return REGISTER_DEFINITIONS[type].fields.find(field => field.key === key)?.label ?? key;
}

function amount(data: FarmRecordData[], key: string) {
  return data.reduce((sum, row) => sum + (Number(row[key] ?? 0) || 0), 0);
}

function Mark() {
  return (
    <div className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 44 44" fill="none">
        <path d="M8 35V18.5L22 9l14 9.5V35H8Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M14 35V24h16v11M18 16h8M22 16v4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M22 20c-3.2 0-5.2 2.3-5.2 5.1 0 2.3 1.4 3.8 3.5 3.8 1.1 0 2-.5 2.6-1.3.5.8 1.4 1.3 2.5 1.3 2.1 0 3.5-1.5 3.5-3.8 0-2.8-2-5.1-5.2-5.1h-1.7Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function Home() {
  const localMode = isLocalLedgerMode();
  const auth = useAuth();
  const [activeView, setActiveView] = useState<View>("dashboard");
  const [selectedBatch, setSelectedBatch] = useState("");
  const [modal, setModal] = useState<{ type: RecordType; record?: FarmRecord } | null>(null);
  const [searchText, setSearchText] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localRecords, setLocalRecords] = useState<FarmRecord[]>(() =>
    localMode ? listLocalRecords() : [],
  );
  const [localSaving, setLocalSaving] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const recordsQuery = trpc.farmRecords.list.useQuery(undefined, {
    enabled: !localMode && auth.isAuthenticated,
    refetchOnWindowFocus: false,
  });
  const utils = trpc.useUtils();
  const saveMutation = trpc.farmRecords.save.useMutation({
    onSuccess: async () => {
      await utils.farmRecords.list.invalidate();
      toast.success("Record saved");
      setModal(null);
    },
    onError: error => toast.error(error.message),
  });
  const removeMutation = trpc.farmRecords.remove.useMutation({
    onSuccess: async () => {
      await utils.farmRecords.list.invalidate();
      toast.success("Record deleted");
    },
    onError: error => toast.error(error.message),
  });

  const rawRecords = localMode ? localRecords : ((recordsQuery.data ?? []) as FarmRecord[]);
  const records = useMemo(() => enrichFarmRecords(rawRecords), [rawRecords]);
  const batches = useMemo(() => records
    .filter(record => record.recordType === "batch" && typeof record.data.batchId === "string")
    .map(record => ({
      id: record.id,
      batchId: String(record.data.batchId),
      name: `${record.data.batchId} · ${String(record.data.farmShed ?? "Farm")}`,
    })), [records]);

  useEffect(() => {
    if (selectedBatch && batches.some(batch => batch.batchId === selectedBatch)) return;
    if (batches[0]) setSelectedBatch(batches[0].batchId);
  }, [batches, selectedBatch]);

  const openNew = (type: RecordType) => {
    if (type !== "batch" && batches.length === 0) {
      setActiveView("batch");
      toast.message("Create a batch first so records stay linked to the right flock.");
      return;
    }
    setModal({ type });
  };

  const saveRecord = async (type: RecordType, data: RecordDraft, id?: number) => {
    if (localMode) {
      setLocalSaving(true);
      try {
        saveLocalRecord({ recordType: type, data, ...(id ? { id } : {}) });
        setLocalRecords(listLocalRecords());
        toast.success("Record saved");
        setModal(null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save record.");
      } finally {
        setLocalSaving(false);
      }
      return;
    }
    await saveMutation.mutateAsync({ recordType: type, data, ...(id ? { id } : {}) });
  };

  const deleteRecord = async (record: FarmRecord) => {
    const title = record.recordType === "batch" ? String(record.data.batchId ?? "this batch") : REGISTER_DEFINITIONS[record.recordType].title.toLowerCase();
    if (!window.confirm(`Delete ${title}? This cannot be undone.`)) return;
    if (localMode) {
      try {
        removeLocalRecord(record.id);
        setLocalRecords(listLocalRecords());
        toast.success("Record deleted");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not delete record.");
      }
      return;
    }
    await removeMutation.mutateAsync({ id: record.id });
  };

  const handleExportBackup = () => {
    const json = exportLocalRecordsJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `shedline-farm-records-${today()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Backup exported");
  };

  const handleImportBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!window.confirm("Importing a backup will replace your current browser records. Continue?")) return;
    try {
      const text = await file.text();
      const count = importLocalRecordsJson(text);
      setLocalRecords(listLocalRecords());
      toast.success(`Imported ${count} record${count === 1 ? "" : "s"}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not import backup.");
    }
  };

  if (!localMode && auth.loading) {
    return <div className="auth-screen"><div className="loader-dot" /><p>Opening your farm ledger…</p></div>;
  }

  if (!localMode && !auth.isAuthenticated) {
    return (
      <div className="auth-screen">
        <Mark />
        <p className="eyebrow">BROILER FARM RECORDS</p>
        <h1>Your flock records,<br />in one clear ledger.</h1>
        <p className="auth-copy">Sign in with your Manus account to enter and access your farm records from Android and desktop. Records are private to your account.</p>
        {auth.error && <p className="inline-error">We couldn’t check your sign-in status. Try again or sign in below.</p>}
        <button className="button button-primary button-large" onClick={() => startLogin()}>Sign in with Manus</button>
      </div>
    );
  }

  const userName = localMode ? "Local Farm" : (auth.user?.name || auth.user?.email || "Farm account");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><Mark /><div><strong>Shedline</strong><span>FARM RECORDS</span></div></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <NavButton icon={Gauge} label="Overview" active={activeView === "dashboard"} onClick={() => setActiveView("dashboard")} />
          <div className="nav-caption register-caption">REGISTERS</div>
          {(Object.keys(REGISTER_DEFINITIONS) as RecordType[]).map(type => {
            const Icon = icons[type];
            return <NavButton key={type} icon={Icon} label={REGISTER_DEFINITIONS[type].navLabel} active={activeView === type} onClick={() => setActiveView(type)} />;
          })}
          <div className="nav-caption register-caption">REFERENCE</div>
          <NavButton icon={BookOpen} label="Using this tracker" active={activeView === "guide"} onClick={() => setActiveView("guide")} />
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">{userName.slice(0, 1).toUpperCase()}</div>
          <div className="account-copy">
            <strong>{userName}</strong>
            <span>{localMode ? "Saved in this browser" : "Private farm data"}</span>
          </div>
          {localMode ? (
            <div style={{ display: "flex", gap: "4px" }}>
              <button className="icon-button" aria-label="Export backup" title="Export JSON backup" onClick={handleExportBackup}><Download size={16} /></button>
              <button className="icon-button" aria-label="Import backup" title="Import JSON backup" onClick={() => importInputRef.current?.click()}><Upload size={16} /></button>
            </div>
          ) : (
            <button className="icon-button logout-button" aria-label="Sign out" title="Sign out" onClick={() => void auth.logout().catch(() => toast.error("Could not sign out."))}><LogOut size={17} /></button>
          )}
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand"><Mark /><strong>Shedline</strong></div>
          <div className="desktop-breadcrumb"><span>Farm records</span><span className="breadcrumb-separator">/</span><strong>{viewLabel(activeView)}</strong></div>
          <div className="topbar-actions">
            <span className="privacy-status"><span className="status-dot" /> {localMode ? "Saved in browser" : "Saved to your account"}</span>
            <button className="icon-button mobile-menu-trigger" aria-label="Open navigation" onClick={() => setMobileMenuOpen(value => !value)}><Menu size={20} /></button>
            <div className="topbar-avatar" title={userName}>{userName.slice(0, 1).toUpperCase()}</div>
          </div>
        </header>

        {localMode && <input ref={importInputRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={e => void handleImportBackup(e)} />}

        {mobileMenuOpen && <div className="mobile-nav-popover">
          <NavButton icon={Gauge} label="Overview" active={activeView === "dashboard"} onClick={() => { setActiveView("dashboard"); setMobileMenuOpen(false); }} />
          {(Object.keys(REGISTER_DEFINITIONS) as RecordType[]).map(type => {
            const Icon = icons[type];
            return <NavButton key={type} icon={Icon} label={REGISTER_DEFINITIONS[type].navLabel} active={activeView === type} onClick={() => { setActiveView(type); setMobileMenuOpen(false); }} />;
          })}
          <NavButton icon={BookOpen} label="Using this tracker" active={activeView === "guide"} onClick={() => { setActiveView("guide"); setMobileMenuOpen(false); }} />
          {localMode ? (
            <>
              <button className="mobile-signout" onClick={() => { handleExportBackup(); setMobileMenuOpen(false); }}>Export JSON backup</button>
              <button className="mobile-signout" onClick={() => { importInputRef.current?.click(); setMobileMenuOpen(false); }}>Import JSON backup</button>
            </>
          ) : (
            <button className="mobile-signout" onClick={() => void auth.logout()}>Sign out</button>
          )}
        </div>}

        <main className="content-area">
          {!localMode && recordsQuery.isLoading ? (
            <div className="loading-panel"><div className="loader-dot" /><span>Loading your records…</span></div>
          ) : !localMode && recordsQuery.error ? (
            <div className="error-panel"><h2>Records couldn’t be loaded</h2><p>{recordsQuery.error.message}</p><button className="button button-secondary" onClick={() => void recordsQuery.refetch()}>Try again</button></div>
          ) : activeView === "dashboard" ? (
            <Dashboard records={records} batches={batches} selectedBatch={selectedBatch} onBatchChange={setSelectedBatch} onAdd={openNew} onNavigate={setActiveView} />
          ) : activeView === "guide" ? (
            <TrackerGuide />
          ) : (
            <RegisterPage
              type={activeView}
              records={records.filter(record => record.recordType === activeView)}
              batches={batches}
              allRecords={records}
              searchText={searchText}
              onSearch={setSearchText}
              batchFilter={batchFilter}
              onBatchFilter={setBatchFilter}
              onAdd={() => openNew(activeView)}
              onEdit={record => setModal({ type: activeView, record })}
              onDelete={record => void deleteRecord(record)}
            />
          )}
        </main>
        <footer className="app-footer"><span>Designed for clear, batch-by-batch recordkeeping.</span><span>৳ · kg · birds</span></footer>
      </div>

      {modal && <RecordEditor
        key={`${modal.type}-${modal.record?.id ?? "new"}`}
        type={modal.type}
        record={modal.record}
        batches={batches}
        records={records}
        saving={localMode ? localSaving : saveMutation.isPending}
        onClose={() => setModal(null)}
        onSave={data => saveRecord(modal.type, data, modal.record?.id)}
      />}
    </div>
  );
}

function NavButton({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) {
  return <button className={`nav-item${active ? " active" : ""}`} onClick={onClick} aria-current={active ? "page" : undefined} data-guide-link={label === "Using this tracker" ? "" : undefined}>
    <Icon size={18} strokeWidth={1.9} /><span>{label}</span>{active && <span className="nav-active-mark" />}
  </button>;
}

function Dashboard({ records, batches, selectedBatch, onBatchChange, onAdd, onNavigate }: {
  records: FarmRecord[];
  batches: BatchChoice[];
  selectedBatch: string;
  onBatchChange: (id: string) => void;
  onAdd: (type: RecordType) => void;
  onNavigate: (view: View) => void;
}) {
  const current = records.filter(record => selectedBatch && record.batchId === selectedBatch);
  const batchRecord = records.find(record => record.recordType === "batch" && record.data.batchId === selectedBatch);
  const sales = current.filter(record => record.recordType === "sale").map(record => record.data);
  const expenses = current.filter(record => record.recordType === "expense").map(record => record.data);
  const feeds = current.filter(record => record.recordType === "feedStock").map(record => record.data);
  const mortality = current.filter(record => record.recordType === "mortality").map(record => record.data);
  const deathCount = mortality.filter(row => row.event === "Death").reduce((sum, row) => sum + (Number(row.numberOfBirds ?? 0) || 0), 0);
  const cullCount = mortality.filter(row => row.event === "Culling").reduce((sum, row) => sum + (Number(row.numberOfBirds ?? 0) || 0), 0);
  const gross = amount(sales, "grossSaleValue");
  const expenseTotal = amount(expenses, "totalAmount");
  const due = amount(sales, "amountDue");
  const metrics = [
    { label: "Chicks placed", value: showValue("chicksPlaced", batchRecord?.data.chicksPlaced, "0"), note: "Starting flock", icon: Layers3, tone: "copper" },
    { label: "Recorded deaths", value: showValue("numberOfBirds", deathCount, "0"), note: "Mortality register", icon: Activity, tone: "rose" },
    { label: "Feed used", value: `${showValue("feedUsedKg", amount(feeds, "quantityOutKg"), "0")} kg`, note: "Issued / used", icon: Wheat, tone: "green" },
    { label: "Sales gross value", value: showValue("grossSaleValue", gross, "৳0"), note: "Before deductions", icon: ShoppingCart, tone: "blue" },
  ];

  if (batches.length === 0) {
    return <section className="page-content">
      <div className="page-heading"><div><p className="eyebrow">FLOCK OVERVIEW</p><h1>Your farm ledger</h1><p className="page-subtitle">Batch-linked records for daily operations, health, feed, costs, weights and sales.</p></div></div>
      <div className="empty-welcome">
        <div className="empty-symbol"><Layers3 size={25} /></div>
        <div className="eyebrow">FIRST STEP</div>
        <h2>Create your first batch</h2>
        <p>Start with the flock ID, shed, chick arrival date and placement count. The other registers will link to that batch, keeping flock records separate.</p>
        <button className="button button-primary" onClick={() => onAdd("batch")}><Plus size={17} /> Add a batch</button>
        <button className="text-button" onClick={() => onNavigate("guide")}>Read the workbook notes <span>→</span></button>
      </div>
      <DashboardNotes />
    </section>;
  }

  return <section className="page-content">
    <div className="page-heading dashboard-heading">
      <div><p className="eyebrow">FLOCK OVERVIEW</p><h1>Farm ledger</h1><p className="page-subtitle">A quick read on flock activity and money recorded so far.</p></div>
      <div className="heading-controls">
        <label className="batch-picker"><span>ACTIVE BATCH</span><select value={selectedBatch} onChange={event => onBatchChange(event.target.value)}>{batches.map(batch => <option key={batch.id} value={batch.batchId}>{batch.name}</option>)}</select></label>
        <button className="button button-primary" onClick={() => onAdd("dailyLog")}><Plus size={17} /> Daily entry</button>
      </div>
    </div>

    <div className="metric-grid">
      {metrics.map(metric => <MetricCard key={metric.label} {...metric} />)}
    </div>

    <div className="dashboard-columns">
      <section className="panel summary-panel">
        <div className="panel-heading"><div><p className="eyebrow">BATCH SNAPSHOT</p><h2>{selectedBatch}</h2></div><span className="batch-badge"><span className="status-dot" /> Active record</span></div>
        <div className="summary-table">
          <SummaryRow label="Farm / shed" value={String(batchRecord?.data.farmShed ?? "—")} />
          <SummaryRow label="Arrival date" value={showValue("chickArrivalDate", batchRecord?.data.chickArrivalDate)} />
          <SummaryRow label="Recorded culls" value={showValue("numberOfBirds", cullCount, "0")} />
          <SummaryRow label="Birds sold" value={showValue("birdsSold", amount(sales, "birdsSold"), "0")} />
          <SummaryRow label="Live weight sold" value={`${showValue("liveWeightSoldKg", amount(sales, "liveWeightSoldKg"), "0")} kg`} />
          <SummaryRow label="Feed purchased" value={`${showValue("quantityInKg", amount(feeds, "quantityInKg"), "0")} kg`} />
          <SummaryRow label="Recorded expenses" value={showValue("totalAmount", expenseTotal, "৳0")} />
        </div>
        <div className="result-strip"><div><span>Simple result before unrecorded costs</span><small>Sales gross value less recorded expenses</small></div><strong>{showValue("grossSaleValue", gross - expenseTotal, "৳0")}</strong></div>
        <p className="accounting-note">This is not final profit unless all costs, asset depreciation, owner time, losses, deductions and outstanding payments are accounted for.</p>
      </section>

      <section className="panel receivable-panel">
        <div className="panel-heading"><div><p className="eyebrow">CASH & RECEIVABLES</p><h2>Sales position</h2></div><div className="panel-icon"><Receipt size={18} /></div></div>
        <div className="receivable-primary"><span>Cash received</span><strong>{showValue("cashReceivedTaka", amount(sales, "cashReceivedTaka"), "৳0")}</strong></div>
        <div className="receivable-secondary"><span>Buyer amount due</span><strong>{showValue("amountDue", due, "৳0")}</strong></div>
        <div className="panel-rule" />
        <div className="action-list">
          <QuickLink icon={ClipboardList} label="Record daily flock check" onClick={() => onAdd("dailyLog")} />
          <QuickLink icon={Receipt} label="Add batch expense" onClick={() => onAdd("expense")} />
          <QuickLink icon={ShoppingCart} label="Record a sale" onClick={() => onAdd("sale")} />
        </div>
      </section>
    </div>

    <DashboardNotes />
  </section>;
}

function MetricCard({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: LucideIcon; tone: string }) {
  return <div className={`metric-card tone-${tone}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{note}</small></div>;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return <div className="summary-row"><span>{label}</span><strong>{value}</strong></div>;
}

function QuickLink({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return <button className="quick-link" onClick={onClick}><Icon size={17} /><span>{label}</span><span className="quick-arrow">→</span></button>;
}

function DashboardNotes() {
  return <div className="notice-card"><div className="notice-icon"><BookOpen size={18} /></div><div><strong>Keep the flock story clear</strong><p>Keep separate Batch IDs for separate flocks. Record deaths and culls when they happen, and keep actual cash received separate from amounts still owed.</p></div><a href="#tracker-notes" onClick={event => { event.preventDefault(); document.querySelector<HTMLButtonElement>("[data-guide-link]")?.click(); }}>Read notes <span>→</span></a></div>;
}

function RegisterPage({ type, records, batches, allRecords, searchText, onSearch, batchFilter, onBatchFilter, onAdd, onEdit, onDelete }: {
  type: RecordType;
  records: FarmRecord[];
  batches: BatchChoice[];
  allRecords: FarmRecord[];
  searchText: string;
  onSearch: (value: string) => void;
  batchFilter: string;
  onBatchFilter: (value: string) => void;
  onAdd: () => void;
  onEdit: (record: FarmRecord) => void;
  onDelete: (record: FarmRecord) => void;
}) {
  const definition = REGISTER_DEFINITIONS[type];
  const filtered = records.filter(record => {
    const matchesBatch = !batchFilter || record.batchId === batchFilter;
    const searchable = [record.recordDate ?? "", ...Object.values(record.data).map(value => String(value))].join(" ").toLowerCase();
    return matchesBatch && (!searchText.trim() || searchable.includes(searchText.trim().toLowerCase()));
  });

  return <section className="page-content">
    <div className="page-heading">
      <div><p className="eyebrow">REGISTER</p><h1>{definition.title}</h1><p className="page-subtitle">{definition.description}</p></div>
      <button className="button button-primary add-record-button" onClick={onAdd}><Plus size={17} /> Add record</button>
    </div>
    <div className="register-toolbar">
      <label className="search-box"><Search size={17} /><input value={searchText} onChange={event => onSearch(event.target.value)} placeholder={`Search ${definition.navLabel.toLowerCase()}…`} aria-label={`Search ${definition.navLabel}`} /><kbd>⌕</kbd></label>
      {type !== "batch" && type !== "asset" && <label className="filter-select"><span>Batch</span><select value={batchFilter} onChange={event => onBatchFilter(event.target.value)}><option value="">All batches</option>{batches.map(batch => <option key={batch.id} value={batch.batchId}>{batch.batchId}</option>)}</select></label>}
      <div className="record-count">{filtered.length} {filtered.length === 1 ? "record" : "records"}</div>
    </div>

    {filtered.length === 0 ? (
      <div className="empty-register"><div className="empty-symbol"><ClipboardList size={24} /></div><h2>{records.length ? "No matching records" : "No entries yet"}</h2><p>{records.length ? "Try a different search or batch filter." : `Your ${definition.navLabel.toLowerCase()} entries will appear here.`}</p>{!records.length && <button className="button button-secondary" onClick={onAdd}><Plus size={16} /> Add the first record</button>}</div>
    ) : (
      <div className="records-surface">
        <div className="desktop-table-scroll"><table className="records-table"><thead><tr>{definition.summaryKeys.map(key => <th key={key}>{labelFor(type, key)}</th>)}<th className="actions-heading">ACTIONS</th></tr></thead><tbody>
          {filtered.map(record => <RecordRows key={record.id} type={type} record={record} onEdit={() => onEdit(record)} onDelete={() => onDelete(record)} />)}
        </tbody></table></div>
        <div className="mobile-record-list">{filtered.map(record => <RecordCard key={record.id} type={type} record={record} onEdit={() => onEdit(record)} onDelete={() => onDelete(record)} />)}</div>
      </div>
    )}
    <p className="register-footnote"><span className="status-dot" /> This register is saved to your account and linked by Batch ID.</p>
  </section>;
}

function RecordRows({ type, record, onEdit, onDelete }: { type: RecordType; record: FarmRecord; onEdit: () => void; onDelete: () => void }) {
  const definition = REGISTER_DEFINITIONS[type];
  return <>
    <tr className="record-main-row">
      {definition.summaryKeys.map(key => <td key={key} className={key === definition.summaryKeys[0] ? "primary-cell" : ""}>{showValue(key, record.data[key])}</td>)}
      <td><div className="row-actions"><button className="small-icon-button" title="Edit record" aria-label="Edit record" onClick={onEdit}><Pencil size={15} /></button><button className="small-icon-button danger-icon" title="Delete record" aria-label="Delete record" onClick={onDelete}><X size={16} /></button></div></td>
    </tr>
    <tr className="record-details-row"><td colSpan={definition.summaryKeys.length + 1}><details><summary>View all fields</summary><div className="detail-grid">{definition.fields.filter(field => !field.computed || record.data[field.key] !== undefined).map(field => <div className="detail-item" key={field.key}><span>{field.label}</span><strong>{showValue(field.key, record.data[field.key])}</strong></div>)}</div></details></td></tr>
  </>;
}

function RecordCard({ type, record, onEdit, onDelete }: { type: RecordType; record: FarmRecord; onEdit: () => void; onDelete: () => void }) {
  const definition = REGISTER_DEFINITIONS[type];
  return <article className="record-card">
    <div className="record-card-top"><span className="record-card-date">{showValue(definition.summaryKeys[0], record.data[definition.summaryKeys[0]])}</span><div className="row-actions"><button className="small-icon-button" title="Edit record" aria-label="Edit record" onClick={onEdit}><Pencil size={15} /></button><button className="small-icon-button danger-icon" title="Delete record" aria-label="Delete record" onClick={onDelete}><X size={16} /></button></div></div>
    <div className="record-card-summary">{definition.summaryKeys.slice(1).map(key => <div key={key}><span>{labelFor(type, key)}</span><strong>{showValue(key, record.data[key])}</strong></div>)}</div>
    <details><summary>View all fields</summary><div className="detail-grid">{definition.fields.filter(field => !field.computed || record.data[field.key] !== undefined).map(field => <div className="detail-item" key={field.key}><span>{field.label}</span><strong>{showValue(field.key, record.data[field.key])}</strong></div>)}</div></details>
  </article>;
}

function TrackerGuide() {
  return <section className="page-content guide-page" id="tracker-notes">
    <div className="page-heading"><div><p className="eyebrow">REFERENCE</p><h1>Using this tracker</h1><p className="page-subtitle">A digital version of the workbook’s practical notes and data rules.</p></div></div>
    <div className="guide-grid">
      <GuideCard number="01" title="Keep batches separate" text="Never combine records from two flocks. Batch ID links each register to the right flock. If birds move, note the movement and preserve the original Batch IDs." />
      <GuideCard number="02" title="Record daily observations" text="Use the daily flock log for one row per batch per day. Record what you observe, not guesses. Log deaths and culls on the day they happen; do not hide mortality inside general notes." />
      <GuideCard number="03" title="Track feed in separate rows" text="Use Feed Stock for purchases and daily issues/usage. Keep supplier, feed type, quantity, unit price and receipt reference when available." />
      <GuideCard number="04" title="Separate sales and cash" text="Enter every payment in Expenses and every sale in Sales. Record actual cash received separately from amounts still owed." />
      <GuideCard number="05" title="Health records are not a prescription" text="Record vaccinations, medicines, veterinary visits and advice. Confirm treatment, dose and withdrawal period with a qualified poultry veterinarian and the product label. This tracker does not prescribe a medicine schedule." />
      <GuideCard number="06" title="Interpret weights carefully" text="Record sample size and average bird weight. A small sample is a sample, not an exact whole-flock weight." />
      <GuideCard number="07" title="Use consistent units" text="Enter dates as dates, quantities in kg or birds, and money in ৳. Keep invoices, medicine labels and buyer receipts for reference." />
      <GuideCard number="08" title="Understand the dashboard result" text="The simple result is sales gross value minus recorded expenses. It is not final profit unless all costs, asset depreciation, owner time, losses, deductions and outstanding payments are accounted for." />
    </div>
    <div className="scope-note"><BookOpen size={19} /><p><strong>Scope note</strong><br />This tracker records farm data and results. The separate 200-bird management/planning project remains separate; this app does not dictate an operating plan.</p></div>
  </section>;
}

function GuideCard({ number, title, text }: { number: string; title: string; text: string }) {
  return <article className="guide-card"><span>{number}</span><div><h2>{title}</h2><p>{text}</p></div></article>;
}

function RecordEditor({ type, record, batches, records, saving, onClose, onSave }: {
  type: RecordType;
  record?: FarmRecord;
  batches: BatchChoice[];
  records: FarmRecord[];
  saving: boolean;
  onClose: () => void;
  onSave: (data: RecordDraft) => Promise<void>;
}) {
  const definition = REGISTER_DEFINITIONS[type];
  const [values, setValues] = useState<RecordDraft>(() => {
    const initial: RecordDraft = {};
    for (const field of definition.fields) {
      if (field.computed) continue;
      const saved = record?.data[field.key];
      initial[field.key] = saved === undefined ? (field.kind === "date" && field.required ? today() : "") : saved;
    }
    if (type !== "batch" && !initial.batchId && batches[0]) initial.batchId = batches[0].batchId;
    return initial;
  });
  const [formError, setFormError] = useState("");
  const derived = useMemo(() => {
    const data = values as FarmRecordData;
    let balance: number | undefined;
    if (type === "feedStock") {
      const transactions = records.filter(item => item.recordType === "feedStock" && item.id !== record?.id).map(item => ({
        date: item.recordDate ?? "",
        id: item.id,
        incoming: Number(item.data.quantityInKg ?? 0) || 0,
        outgoing: Number(item.data.quantityOutKg ?? 0) || 0,
      }));
      transactions.push({ date: String(values.date ?? ""), id: Number.MAX_SAFE_INTEGER, incoming: Number(values.quantityInKg ?? 0) || 0, outgoing: Number(values.quantityOutKg ?? 0) || 0 });
      balance = transactions.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).reduce((stock, transaction) => stock + transaction.incoming - transaction.outgoing, 0);
    }
    return enrichPreviewData(type, data, balance);
  }, [type, values, records, record?.id]);

  const setValue = (key: string, value: string | number) => setValues(current => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    try {
      await onSave(values);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save this record.");
    }
  };

  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="record-modal" role="dialog" aria-modal="true" aria-labelledby="record-modal-title">
      <div className="modal-header"><div><p className="eyebrow">{record ? "EDIT ENTRY" : "NEW ENTRY"}</p><h2 id="record-modal-title">{record ? "Edit " : "Add "}{definition.title.toLowerCase()}</h2><p>{definition.description}</p></div><button className="icon-button modal-close" aria-label="Close editor" onClick={onClose}><X size={19} /></button></div>
      <form onSubmit={event => void submit(event)}>
        <div className="form-grid">{definition.fields.map(field => <FieldInput
          key={field.key}
          field={field}
          value={field.computed ? derived[field.key] : values[field.key]}
          disabled={field.computed || (type === "batch" && field.key === "batchId" && Boolean(record))}
          batchOptions={field.key === "batchId" && type !== "batch" ? batches : undefined}
          onChange={value => setValue(field.key, value)}
        />)}</div>
        {type === "health" && <p className="form-caution"><HeartPulse size={16} /> Follow a qualified poultry veterinarian’s instructions and the product label. No medicine schedule is provided here.</p>}
        {type === "weightSample" && <p className="form-caution"><Scale size={16} /> Sample weights describe the sampled birds; do not treat a small sample as an exact whole-flock weight.</p>}
        {type === "batch" && record && <p className="field-hint modal-hint">Batch ID is locked after creation to protect linked flock records.</p>}
        {formError && <div className="form-error">{formError}</div>}
        <div className="modal-footer"><button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving…" : <><Check size={16} /> Save record</>}</button></div>
      </form>
    </section>
  </div>;
}

function enrichPreviewData(type: RecordType, values: FarmRecordData, feedBalance?: number): FarmRecordData {
  return deriveRecordData(type, values, feedBalance);
}

function FieldInput({ field, value, disabled, batchOptions, onChange }: {
  field: FieldDefinition;
  value: unknown;
  disabled: boolean;
  batchOptions?: BatchChoice[];
  onChange: (value: string | number) => void;
}) {
  const id = `record-${field.key}`;
  const valueString = value === undefined || value === null ? "" : String(value);
  const required = Boolean(field.required);
  const className = `form-control${disabled ? " is-computed" : ""}`;

  return <div className={`form-field${field.kind === "textarea" ? " field-wide" : ""}`}>
    <label htmlFor={id}>{field.label}{required && <span className="required-mark"> *</span>}</label>
    {field.kind === "textarea" ? (
      <textarea id={id} className={className} value={valueString} onChange={event => onChange(event.target.value)} required={required} rows={3} disabled={disabled} placeholder={field.placeholder} />
    ) : field.kind === "select" ? (
      <select id={id} className={className} value={valueString} onChange={event => onChange(event.target.value)} required={required} disabled={disabled}>
        <option value="">{field.key === "batchId" ? "Select a batch" : "Select…"}</option>
        {batchOptions ? batchOptions.map(batch => <option key={batch.id} value={batch.batchId}>{batch.name}</option>) : field.options?.map(option => <option value={option} key={option}>{option}</option>)}
      </select>
    ) : (
      <input id={id} className={className} type={field.kind === "number" ? "number" : field.kind === "date" ? "date" : "text"} value={valueString} onChange={event => onChange(field.kind === "number" && event.target.value !== "" ? Number(event.target.value) : event.target.value)} required={required} disabled={disabled} min={field.kind === "number" ? "0" : undefined} step={field.kind === "number" ? field.step ?? "any" : undefined} placeholder={field.placeholder} />
    )}
    {field.help && <small className="field-hint">{field.help}</small>}
    {disabled && field.computed && <small className="computed-label">Calculated</small>}
  </div>;
}
