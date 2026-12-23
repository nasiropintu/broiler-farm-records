import { startLogin } from "@/const";
import { useTheme } from "@/contexts/ThemeContext";
import { useDialogFocus } from "@/hooks/useDialogFocus";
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
  expenseScope,
  FIXED_EXPENSE_CATEGORIES,
  BATCH_EXPENSE_CATEGORIES,
  REGISTER_DEFINITIONS,
  type FarmRecord,
  type FarmRecordData,
  deriveRecordData,
  type FieldDefinition,
  type RecordType,
} from "@shared/farmRecords";
import { expenseLabels } from "@/lib/expenseLabels";
import { ManagementPlanPage } from "@/components/ManagementPlanPage";
import { DashboardPro } from "@/components/DashboardPro";
import { CommandPalette } from "@/components/CommandPalette";
import { SheetsSyncPage } from "@/components/SheetsSyncPage";
import {
  getFieldDisplay,
  getRegisterDisplay,
  GUIDE_CARDS_BN,
  loadSavedLang,
  saveLang,
  translateOption,
  UI_STRINGS,
  type Lang,
} from "@/lib/i18n";
import {
  Activity,
  BookOpen,
  Boxes,
  CalendarDays,
  Check,
  ClipboardList,
  Download,
  HeartPulse,
  Languages,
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
  Moon,
  PanelLeft,
  Search as SearchIcon,
  Sheet,
  Sun,
  Upload,
  Wheat,
  X,
  Gauge,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

type View = "dashboard" | "calendar" | "guide" | "sheets" | RecordType;
type RecordDraft = Record<string, string | number | boolean>;
type BatchChoice = { id: number; batchId: string; name: string; chickArrivalDate?: string };

const icons: Record<RecordType, LucideIcon> = {
  batch: Layers3,
  dailyLog: ClipboardList,
  feedStock: Wheat,
  expense: Receipt,
  expenseCategory: Receipt,
  mortality: Skull,
  health: HeartPulse,
  weightSample: Scale,
  sale: ShoppingCart,
  asset: Boxes,
};

const viewLabel = (view: View, lang: Lang) => {
  const s = UI_STRINGS[lang];
  if (view === "dashboard") return s.overview;
  if (view === "calendar") return s.calendarNav;
  if (view === "guide") return s.guideNav;
  if (view === "sheets") return lang === "bn" ? "Google Sheets সিঙ্ক" : "Google Sheets sync";
  return getRegisterDisplay(view, REGISTER_DEFINITIONS[view], lang).navLabel;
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
  "expenseAmountTaka", "amountPaidTaka", "outstandingTaka",
]);
const moneyKeys = new Set([
  "purchasePricePerChick", "transportTaka", "unitPricePerKg", "totalPurchaseValue", "unitCostTaka", "totalAmount",
  "costTaka", "pricePerKgTaka", "grossSaleValue", "otherDeductionsTaka", "netAmount", "cashReceivedTaka",
  "amountDue", "unitPriceTaka", "totalCostTaka", "expenseAmountTaka", "amountPaidTaka", "outstandingTaka",
]);
const booleanLike = new Set(["paid"]);

function showValue(key: string, value: unknown, lang: Lang, empty = "—") {
  const s = UI_STRINGS[lang];
  if (value === undefined || value === null || value === "") return empty;
  if (booleanLike.has(key)) return value === true || value === "Yes" ? s.yes : value === false || value === "No" ? s.no : String(value);
  if (numericKeys.has(key) && typeof value === "number" && Number.isFinite(value)) {
    const digits = moneyKeys.has(key) ? 2 : key.toLowerCase().includes("kg") ? 3 : 0;
    const formatted = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-BD", { maximumFractionDigits: digits }).format(value);
    return moneyKeys.has(key) ? `৳${formatted}` : formatted;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date);
  }
  return translateOption(String(value), lang);
}

function labelFor(type: RecordType, key: string, lang: Lang) {
  const field = REGISTER_DEFINITIONS[type].fields.find(item => item.key === key);
  if (!field) return key;
  return getFieldDisplay(type, field, lang).label;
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
  const [lang, setLang] = useState<Lang>(() => loadSavedLang());
  const s = UI_STRINGS[lang];
  const [activeView, setActiveView] = useState<View>("dashboard");
  const [selectedBatch, setSelectedBatch] = useState("");
  const [modal, setModal] = useState<{ type: RecordType; record?: FarmRecord; initialDate?: string; scope?: "Fixed" | "Batch" } | null>(null);
  const [searchText, setSearchText] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const quickAddRef = useDialogFocus(quickAddOpen, () => setQuickAddOpen(false));
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const [localRecords, setLocalRecords] = useState<FarmRecord[]>(() =>
    localMode ? listLocalRecords() : [],
  );
  const [localSaving, setLocalSaving] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (modal || quickAddOpen) return;
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target?.closest("input, textarea, select, [contenteditable]"));
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(value => !value);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, quickAddOpen]);

  const toggleLang = () => {
    const next: Lang = lang === "en" ? "bn" : "en";
    setLang(next);
    saveLang(next);
  };

  const recordsQuery = trpc.farmRecords.list.useQuery(undefined, {
    enabled: !localMode && auth.isAuthenticated,
    refetchOnWindowFocus: false,
  });
  const utils = trpc.useUtils();
  const saveMutation = trpc.farmRecords.save.useMutation({
    onSuccess: async () => {
      await utils.farmRecords.list.invalidate();
      toast.success(s.toastSaved);
      setModal(null);
    },
    onError: error => toast.error(error.message),
  });
  const removeMutation = trpc.farmRecords.remove.useMutation({
    onSuccess: async () => {
      await utils.farmRecords.list.invalidate();
      toast.success(s.toastDeleted);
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
      chickArrivalDate: typeof record.data.chickArrivalDate === "string" ? record.data.chickArrivalDate : undefined,
    })), [records]);

  useEffect(() => {
    if (selectedBatch && batches.some(batch => batch.batchId === selectedBatch)) return;
    if (batches[0]) setSelectedBatch(batches[0].batchId);
  }, [batches, selectedBatch]);

  const openNew = (type: RecordType, initialDate?: string) => {
    if (type !== "batch" && type !== "expenseCategory" && type !== "expense" && batches.length === 0) {
      setActiveView("batch");
      toast.message(s.toastCreateBatchFirst);
      return;
    }
    setModal({ type, initialDate, ...(type === "expense" ? { scope: batches.length ? "Batch" : "Fixed" } : {}) });
  };

  const saveRecord = async (type: RecordType, data: RecordDraft, id?: number) => {
    if (localMode) {
      setLocalSaving(true);
      try {
        saveLocalRecord({ recordType: type, data, ...(id ? { id } : {}) });
        setLocalRecords(listLocalRecords());
        toast.success(s.toastSaved);
        setModal(null);
      } catch (error) {
        throw error;
      } finally {
        setLocalSaving(false);
      }
      return;
    }
    await saveMutation.mutateAsync({ recordType: type, data, ...(id ? { id } : {}) });
  };

  const deleteRecord = async (record: FarmRecord) => {
    const title = record.recordType === "batch" ? String(record.data.batchId ?? "this batch") : getRegisterDisplay(record.recordType, REGISTER_DEFINITIONS[record.recordType], lang).title.toLowerCase();
    if (!window.confirm(`${s.confirmDeletePrefix} ${title}? ${s.confirmDeleteSuffix}`)) return;
    if (localMode) {
      try {
        removeLocalRecord(record.id);
        setLocalRecords(listLocalRecords());
        toast.success(s.toastDeleted);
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
    toast.success(s.toastExported);
  };

  const handleImportBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!window.confirm(s.confirmImport)) return;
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
    return <div className="auth-screen" role="status"><div className="loader-dot" /><p>{lang === "bn" ? "খামারের হিসাব খোলা হচ্ছে…" : "Opening your farm ledger…"}</p></div>;
  }

  if (!localMode && !auth.isAuthenticated) {
    return (
      <div className="auth-screen">
        <Mark />
        <p className="eyebrow">{lang === "bn" ? "ব্রয়লার খামারের রেকর্ড" : "BROILER FARM RECORDS"}</p>
        <h1>{lang === "bn" ? <>আপনার ঝাঁকের রেকর্ড,<br />একটি পরিষ্কার খাতায়।</> : <>Your flock records,<br />in one clear ledger.</>}</h1>
        <p className="auth-copy">{lang === "bn" ? "অ্যান্ড্রয়েড ও কম্পিউটার থেকে খামারের রেকর্ড দেখতে Manus অ্যাকাউন্ট দিয়ে সাইন ইন করুন।" : "Sign in with your Manus account to access your farm records from Android and desktop. Records are private to your account."}</p>
        {auth.error && <p className="inline-error">{lang === "bn" ? "সাইন ইন অবস্থা জানা যায়নি। আবার চেষ্টা করুন।" : "We couldn’t check your sign-in status. Try again or sign in below."}</p>}
        <button className="button button-primary button-large" onClick={() => startLogin()}>{lang === "bn" ? "Manus দিয়ে সাইন ইন" : "Sign in with Manus"}</button>
        <button className="auth-language" onClick={toggleLang}><Languages size={15} /> {lang === "en" ? "বাংলা" : "English"}</button>
      </div>
    );
  }

  const userName = localMode ? s.localFarm : (auth.user?.name || auth.user?.email || s.farmAccount);

  return (
    <div className={`app-shell${railCollapsed ? " rail-collapsed" : ""}`}>
      <aside className="sidebar">
        <div className="brand-lockup"><Mark /><div className="brand-text"><strong>{s.brandName} <span className="brand-version">v2.0</span></strong><span>{s.brandSub}</span></div><button type="button" className="rail-toggle" aria-label={railCollapsed ? (lang === "bn" ? "সাইডবার খুলুন" : "Expand sidebar") : (lang === "bn" ? "সাইডবার বন্ধ করুন" : "Collapse sidebar")} onClick={() => setRailCollapsed(value => !value)}><PanelLeft size={15} /></button></div>
        <div className="nav-caption">{s.workspace}</div>
        <nav className="side-nav" aria-label="Main navigation">
          <NavButton icon={Gauge} label={s.overview} active={activeView === "dashboard"} onClick={() => setActiveView("dashboard")} count={records.length} />
          <NavButton icon={CalendarDays} label={s.calendarNav} active={activeView === "calendar"} onClick={() => setActiveView("calendar")} />
          <div className="nav-caption register-caption">{s.registers}</div>
          {(Object.keys(REGISTER_DEFINITIONS) as RecordType[]).filter(type => type !== "expenseCategory").map(type => {
            const Icon = icons[type];
            return <NavButton key={type} icon={Icon} label={getRegisterDisplay(type, REGISTER_DEFINITIONS[type], lang).navLabel} active={activeView === type} onClick={() => setActiveView(type)} count={records.filter(record => record.recordType === type).length} />;
          })}
          <div className="nav-caption register-caption">{s.reference}</div>
          <NavButton icon={Sheet} label={viewLabel("sheets", lang)} active={activeView === "sheets"} onClick={() => setActiveView("sheets")} />
          <NavButton icon={BookOpen} label={s.guideNav} active={activeView === "guide"} onClick={() => setActiveView("guide")} isGuide />
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">{userName.slice(0, 1).toUpperCase()}</div>
          <div className="account-copy">
            <strong>{userName}</strong>
            <span>{localMode ? s.savedInBrowser : s.privateFarmData}</span>
          </div>
          {localMode ? (
            <div style={{ display: "flex", gap: "4px" }}>
              <button className="icon-button" aria-label={s.exportBackup} title={s.exportBackup} onClick={handleExportBackup}><Download size={16} /></button>
              <button className="icon-button" aria-label={s.importBackup} title={s.importBackup} onClick={() => importInputRef.current?.click()}><Upload size={16} /></button>
            </div>
          ) : (
            <button className="icon-button logout-button" aria-label={s.signOut} title={s.signOut} onClick={() => void auth.logout().catch(() => toast.error("Could not sign out."))}><LogOut size={17} /></button>
          )}
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand"><Mark /><strong>{s.brandName}</strong></div>
          <div className="desktop-breadcrumb"><span>{s.breadcrumbRoot}</span><span className="breadcrumb-separator">/</span><strong>{viewLabel(activeView, lang)}</strong></div>
          <div className="topbar-actions">
            <button type="button" className="topbar-search" onClick={() => setPaletteOpen(true)} aria-label={lang === "bn" ? "খুঁজুন (Ctrl+K)" : "Search (Ctrl+K)"}>
              <SearchIcon size={15} />
              <span>{lang === "bn" ? "খুঁজুন…" : "Search…"}</span>
              <kbd>Ctrl K</kbd>
            </button>
            {batches.length > 1 && (
              <label className="topbar-batch">
                <select value={selectedBatch} onChange={event => setSelectedBatch(event.target.value)} aria-label={s.activeBatch}>
                  {batches.map(batch => <option key={batch.id} value={batch.batchId}>{batch.name}</option>)}
                </select>
              </label>
            )}
            <button type="button" className="lang-switch-button" onClick={toggleLang} aria-label="Switch language">
              <Languages size={15} />
              <span>{lang === "en" ? "বাংলা" : "English"}</span>
            </button>
            <button type="button" className="theme-toggle-button" aria-label={isDark ? (lang === "bn" ? "লাইট থিম" : "Light theme") : (lang === "bn" ? "ডার্ক থিম" : "Dark theme")} title={isDark ? (lang === "bn" ? "লাইট থিম" : "Light theme") : (lang === "bn" ? "ডার্ক থিম" : "Dark theme")} onClick={() => toggleTheme?.()}>
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <span className="privacy-status"><span className="status-dot" /> {localMode ? s.savedInBrowserShort : s.savedToAccount}</span>
            <button className="icon-button mobile-menu-trigger" aria-label="Open navigation" onClick={() => setMobileMenuOpen(value => !value)}><Menu size={20} /></button>
            <div className="topbar-avatar" title={userName}>{userName.slice(0, 1).toUpperCase()}</div>
          </div>
        </header>

        {localMode && <input ref={importInputRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={e => void handleImportBackup(e)} />}

        {mobileMenuOpen && (
          <>
            <div className="drawer-backdrop" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
            <aside className="mobile-drawer" aria-label="Mobile navigation">
              <div className="drawer-close-row">
                <div className="brand-lockup" style={{ padding: 0 }}><Mark /><div className="brand-text"><strong>{s.brandName} <span className="brand-version">v2.0</span></strong><span>{s.brandSub}</span></div></div>
                <button type="button" className="icon-button" aria-label={lang === "bn" ? "বন্ধ করুন" : "Close"} onClick={() => setMobileMenuOpen(false)}><X size={20} /></button>
              </div>
              <div className="nav-caption">{s.workspace}</div>
              <nav className="side-nav">
                <NavButton icon={Gauge} label={s.overview} active={activeView === "dashboard"} onClick={() => { setActiveView("dashboard"); setMobileMenuOpen(false); }} count={records.length} />
                <NavButton icon={CalendarDays} label={s.calendarNav} active={activeView === "calendar"} onClick={() => { setActiveView("calendar"); setMobileMenuOpen(false); }} />
                <div className="nav-caption register-caption">{s.registers}</div>
                {(Object.keys(REGISTER_DEFINITIONS) as RecordType[]).filter(type => type !== "expenseCategory").map(type => {
                  const Icon = icons[type];
                  return <NavButton key={type} icon={Icon} label={getRegisterDisplay(type, REGISTER_DEFINITIONS[type], lang).navLabel} active={activeView === type} onClick={() => { setActiveView(type); setMobileMenuOpen(false); }} count={records.filter(record => record.recordType === type).length} />;
                })}
                <div className="nav-caption register-caption">{s.reference}</div>
                <NavButton icon={Sheet} label={viewLabel("sheets", lang)} active={activeView === "sheets"} onClick={() => { setActiveView("sheets"); setMobileMenuOpen(false); }} />
                <NavButton icon={BookOpen} label={s.guideNav} active={activeView === "guide"} onClick={() => { setActiveView("guide"); setMobileMenuOpen(false); }} isGuide />
              </nav>
              <div className="sidebar-footer">
                <div className="avatar">{userName.slice(0, 1).toUpperCase()}</div>
                <div className="account-copy"><strong>{userName}</strong><span>{localMode ? s.savedInBrowser : s.privateFarmData}</span></div>
                {localMode ? (
                  <div className="sidebar-actions">
                    <button className="icon-button logout-button" aria-label={s.exportBackup} title={s.exportBackup} onClick={() => { handleExportBackup(); setMobileMenuOpen(false); }}><Download size={16} /></button>
                    <button className="icon-button logout-button" aria-label={s.importBackup} title={s.importBackup} onClick={() => { importInputRef.current?.click(); setMobileMenuOpen(false); }}><Upload size={16} /></button>
                  </div>
                ) : (
                  <button className="icon-button logout-button" aria-label={s.signOut} title={s.signOut} onClick={() => void auth.logout().catch(() => toast.error("Could not sign out."))}><LogOut size={17} /></button>
                )}
              </div>
            </aside>
          </>
        )}

        <main className="content-area">
          {!localMode && recordsQuery.isLoading ? (
            <div className="loading-panel"><div className="loader-dot" /><span>{s.loadingRecords}</span></div>
          ) : !localMode && recordsQuery.error ? (
            <div className="error-panel"><h2>{s.loadErrorTitle}</h2><p>{recordsQuery.error.message}</p><button className="button button-secondary" onClick={() => void recordsQuery.refetch()}>{s.tryAgain}</button></div>
          ) : activeView === "dashboard" ? (
            batches.length === 0 ? (
              <section className="page-content">
                <div className="page-heading"><div><p className="eyebrow">{s.flockOverview}</p><h1>{s.yourFarmLedger}</h1><p className="page-subtitle">{s.emptySubtitle}</p></div></div>
                <div className="empty-welcome">
                  <div className="empty-symbol"><Layers3 size={25} /></div>
                  <div className="eyebrow">{s.firstStep}</div>
                  <h2>{s.createFirstBatch}</h2>
                  <p>{s.createFirstBatchDesc}</p>
                  <div className="empty-steps">
                    <div className="empty-step"><span>01</span><p>{lang === "bn" ? "ব্যাচ তৈরি করুন — আইডি, শেড ও বাচ্চা আসার তারিখ লিখুন।" : "Create the batch — ID, shed and chick arrival date."}</p></div>
                    <div className="empty-step"><span>02</span><p>{lang === "bn" ? "প্রতিদিন দৈনিক লগে ঝাঁকের অবস্থা লিখুন।" : "Log the flock daily — birds, feed, water and temperature."}</p></div>
                    <div className="empty-step"><span>03</span><p>{lang === "bn" ? "ওজন, খরচ ও বিক্রি যোগ করলেই ড্যাশবোর্ড পূর্ণ হবে।" : "Add weights, expenses and sales to fill the dashboard."}</p></div>
                  </div>
                  <button className="button button-primary button-large" onClick={() => openNew("batch")}><Plus size={17} /> {s.addBatch}</button>
                  <div><button className="text-button" onClick={() => setActiveView("guide")}>{s.readWorkbookNotes} <span>→</span></button></div>
                </div>
                <DashboardNotes lang={lang} />
              </section>
            ) : (
              <DashboardPro lang={lang} records={records} batches={batches} selectedBatch={selectedBatch} onBatchChange={setSelectedBatch} onAdd={openNew} onNavigate={view => setActiveView(view as View)} />
            )
          ) : activeView === "calendar" ? (
            <ManagementPlanPage lang={lang} batches={batches} selectedBatch={selectedBatch} onBatchChange={setSelectedBatch} onLogDaily={date => openNew("dailyLog", date)} />
          ) : activeView === "expense" ? (
            <ExpenseWorkspace
              lang={lang} records={records} batches={batches}
              onAdd={scope => {
                if (scope === "Batch" && !batches.length) {
                  setActiveView("batch");
                  toast.message(s.toastCreateBatchFirst);
                } else setModal({ type: "expense", scope });
              }}
              onCategory={() => setModal({ type: "expenseCategory" })}
              onEdit={record => setModal({ type: record.recordType, record })}
              onDelete={record => void deleteRecord(record)}
              onNavigateBatch={() => setActiveView("batch")}
            />
          ) : activeView === "sheets" ? (
            <SheetsSyncPage lang={lang} records={records} />
          ) : activeView === "guide" ? (
            <TrackerGuide lang={lang} />
          ) : (
            <RegisterPage
              lang={lang}
              localMode={localMode}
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
        <footer className="app-footer"><span>{s.footerTagline}</span><span>{s.footerUnits}</span></footer>

        <nav className="bottom-nav" aria-label="Primary">
          <button type="button" className={`bottom-nav-item${activeView === "dashboard" ? " active" : ""}`} onClick={() => setActiveView("dashboard")} aria-current={activeView === "dashboard" ? "page" : undefined}>
            <Gauge size={19} /><span>{s.overview}</span>
          </button>
          <button type="button" className={`bottom-nav-item${activeView === "dailyLog" ? " active" : ""}`} onClick={() => setActiveView("dailyLog")} aria-current={activeView === "dailyLog" ? "page" : undefined}>
            <ClipboardList size={19} /><span>{getRegisterDisplay("dailyLog", REGISTER_DEFINITIONS.dailyLog, lang).navLabel}</span>
          </button>
          <button type="button" className="bottom-nav-add" aria-label={lang === "bn" ? "দ্রুত যোগ" : "Quick add"} onClick={() => setQuickAddOpen(true)}><Plus size={24} /></button>
          <button type="button" className={`bottom-nav-item${activeView === "calendar" ? " active" : ""}`} onClick={() => setActiveView("calendar")} aria-current={activeView === "calendar" ? "page" : undefined}>
            <CalendarDays size={19} /><span>{s.calendarNav}</span>
          </button>
          <button type="button" className="bottom-nav-item" onClick={() => setMobileMenuOpen(true)}>
            <Menu size={19} /><span>{lang === "bn" ? "মেনু" : "Menu"}</span>
          </button>
        </nav>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        lang={lang}
        batches={batches}
        onNavigate={view => { setActiveView(view as View); setMobileMenuOpen(false); }}
        onAdd={type => openNew(type)}
        onBatchChange={setSelectedBatch}
        onToggleLang={toggleLang}
        onToggleTheme={() => toggleTheme?.()}
        isDark={isDark}
        registerIcons={icons}
      />

      {quickAddOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setQuickAddOpen(false); }}>
          <section ref={quickAddRef} className="record-modal" role="dialog" aria-modal="true" aria-label={lang === "bn" ? "দ্রুত যোগ" : "Quick add"} style={{ width: "min(460px, 100%)" }}>
            <div className="modal-header"><div><p className="eyebrow">{lang === "bn" ? "দ্রুত যোগ" : "QUICK ADD"}</p><h2>{lang === "bn" ? "কী যোগ করবেন?" : "What will you add?"}</h2></div><button className="icon-button modal-close" aria-label={s.closeEditor} onClick={() => setQuickAddOpen(false)}><X size={19} /></button></div>
            <div className="quick-add-sheet">
              <div className="quick-add-grid">
                {(Object.keys(REGISTER_DEFINITIONS) as RecordType[]).filter(type => type !== "expenseCategory").map(type => {
                  const Icon = icons[type];
                  return (
                    <button key={type} type="button" className="quick-add-item" onClick={() => { setQuickAddOpen(false); openNew(type); }}>
                      <span className="metric-icon"><Icon size={18} /></span>
                      <span>{getRegisterDisplay(type, REGISTER_DEFINITIONS[type], lang).navLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {modal && <RecordEditor
        key={`${modal.type}-${modal.record?.id ?? "new"}-${modal.initialDate ?? ""}`}
        lang={lang}
        type={modal.type}
        record={modal.record}
        initialDate={modal.initialDate}
        initialScope={modal.scope}
        batches={batches}
        records={records}
        saving={localMode ? localSaving : saveMutation.isPending}
        onClose={() => setModal(null)}
        onSave={data => saveRecord(modal.type, data, modal.record?.id)}
      />}
    </div>
  );
}

function NavButton({ icon: Icon, label, active, onClick, isGuide, count }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void; isGuide?: boolean; count?: number }) {
  return <button className={`nav-item${active ? " active" : ""}`} onClick={onClick} aria-current={active ? "page" : undefined} data-guide-link={isGuide ? "" : undefined} title={label}>
    <Icon size={18} strokeWidth={1.9} /><span className="nav-label">{label}</span>{typeof count === "number" && count > 0 && <span className="nav-count">{count}</span>}{active && <span className="nav-active-mark" />}
  </button>;
}

type ExpenseTab = "overview" | "fixed" | "batch" | "setup";

function ExpenseWorkspace({ lang, records, batches, onAdd, onCategory, onEdit, onDelete, onNavigateBatch }: {
  lang: Lang;
  records: FarmRecord[];
  batches: BatchChoice[];
  onAdd: (scope: "Fixed" | "Batch") => void;
  onCategory: () => void;
  onEdit: (record: FarmRecord) => void;
  onDelete: (record: FarmRecord) => void;
  onNavigateBatch: () => void;
}) {
  const t = expenseLabels(lang);
  const [tab, setTab] = useState<ExpenseTab>("overview");
  const [month, setMonth] = useState("");
  const [batch, setBatch] = useState("");
  const [search, setSearch] = useState("");
  const expenses = records.filter(row => row.recordType === "expense");
  const period = expenses.filter(row => !month || row.recordDate?.startsWith(month));
  const fixed = period.filter(row => expenseScope(row.data) === "Fixed");
  const batchRows = period.filter(row => expenseScope(row.data) === "Batch");
  const sum = (rows: FarmRecord[], key: string) => amount(rows.map(row => row.data), key);
  const total = sum(period, "totalAmount");
  const outstanding = sum(period, "outstandingTaka");
  const money = (value: number) => showValue("totalAmount", value, lang);
  const selected = (tab === "fixed" ? fixed : batchRows).filter(row =>
    (tab !== "batch" || !batch || row.batchId === batch) &&
    (!search.trim() || Object.values(row.data).join(" ").toLowerCase().includes(search.trim().toLowerCase()))
  );
  const categories = records.filter(row => row.recordType === "expenseCategory");
  const breakdown = Array.from(period.reduce((map, row) => {
    const name = String(row.data.category || "Other");
    map.set(name, (map.get(name) ?? 0) + Number(row.data.totalAmount ?? 0));
    return map;
  }, new Map<string, number>())).sort((a, b) => b[1] - a[1]);
  const exportCsv = () => {
    const keys = ["date", "expenseScope", "batchId", "category", "description", "supplierPaidTo", "frequency",
      "quantity", "unit", "unitCostTaka", "totalAmount", "paid", "amountPaidTaka", "outstandingTaka",
      "dueDate", "paymentMethod", "receiptReference", "notes"];
    const cell = (value: unknown) => {
      let text = String(value ?? "");
      if (/^[=+@\-\t\r]/.test(text) && typeof value !== "number") text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const rows = tab === "overview" ? period : selected;
    const csv = [keys.map(cell).join(","), ...rows.map(row => keys.map(key => cell(row.data[key])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `farm-expenses-${tab}-${month || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const tabs: { id: ExpenseTab; label: string }[] = [
    { id: "overview", label: t.overview }, { id: "fixed", label: t.fixed },
    { id: "batch", label: t.batch }, { id: "setup", label: t.setup },
  ];
  return <section className="page-content expense-workspace">
    <div className="page-heading">
      <div><p className="eyebrow">{t.eyebrow}</p><h1>{t.title}</h1><p className="page-subtitle">{t.subtitle}</p></div>
      {tab !== "setup" && <button className="button button-primary" onClick={() => onAdd(tab === "fixed" || (tab === "overview" && !batches.length) ? "Fixed" : "Batch")}>
        <Plus size={17} /> {tab === "fixed" || (tab === "overview" && !batches.length) ? t.addFixed : t.addBatch}
      </button>}
      {tab === "setup" && <button className="button button-primary" onClick={onCategory}><Plus size={17} /> {t.addCategory}</button>}
    </div>
    <div className="expense-tabs" role="tablist" aria-label={t.title}>
      {tabs.map(item => <button key={item.id} role="tab" aria-selected={tab === item.id} className={tab === item.id ? "selected" : ""} onClick={() => { setTab(item.id); setSearch(""); }}>{item.label}</button>)}
    </div>
    {tab !== "setup" && <div className="expense-period">
      <label>{t.month} <input type="month" value={month} onChange={event => setMonth(event.target.value)} /></label>
      {month && <button className="text-button" onClick={() => setMonth("")}>{t.allTime}</button>}
      {!month && <span>{t.allTime}</span>}
      <button className="button button-secondary expense-export" onClick={exportCsv}><Download size={15} /> {t.export}</button>
    </div>}
    {tab === "overview" && <>
      <p className="expense-muted">{t.allocation}</p>
      <div className="metric-grid expense-metrics">
        <MetricCard label={t.total} value={money(total)} note={month || t.allTime} icon={Receipt} tone="copper" />
        <MetricCard label={t.paid} value={money(total - outstanding)} note={t.paid} icon={Check} tone="green" />
        <MetricCard label={t.outstanding} value={money(outstanding)} note={t.outstanding} icon={CalendarDays} tone="rose" />
      </div>
      <div className="dash-grid-main">
        <section className="panel summary-panel">
          <div className="panel-heading"><h2>{t.breakdown}</h2></div>
          {breakdown.length ? <div className="summary-table">{breakdown.map(([name, value]) =>
            <SummaryRow key={name} label={translateOption(name, lang)} value={money(value)} />
          )}</div> : <p className="expense-muted">{t.noCosts}</p>}
        </section>
        <section className="panel summary-panel">
          <div className="panel-heading"><h2>{t.overview}</h2></div>
          <div className="summary-table">
            <SummaryRow label={t.fixedTotal} value={money(sum(fixed, "totalAmount"))} />
            <SummaryRow label={t.batchTotal} value={money(sum(batchRows, "totalAmount"))} />
          </div>
          <div className="action-list">
            <QuickLink icon={Plus} label={t.addFixed} onClick={() => onAdd("Fixed")} />
            <QuickLink icon={Plus} label={t.addBatch} onClick={() => onAdd("Batch")} />
          </div>
        </section>
      </div>
      {expenses.some(row => Number(row.data.outstandingTaka ?? 0) > 0) && <p className="register-footnote">{t.outstanding} · {money(outstanding)}</p>}
    </>}
    {(tab === "fixed" || tab === "batch") && <>
      <p className="expense-muted">{tab === "fixed" ? t.fixedHelp : t.batchHelp}</p>
      <div className="register-toolbar">
        <label className="search-box"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={UI_STRINGS[lang].searchPlaceholder} /></label>
        {tab === "batch" && <label className="filter-select"><span>{t.batchLabel}</span><select value={batch} onChange={event => setBatch(event.target.value)}>
          <option value="">{UI_STRINGS[lang].allBatches}</option>
          {batches.map(item => <option key={item.id} value={item.batchId}>{item.name}</option>)}
        </select></label>}
        <div className="record-count">{money(sum(selected, "totalAmount"))}</div>
      </div>
      {!selected.length ? <div className="empty-register"><h2>{t.noCosts}</h2>
        {tab === "batch" && !batches.length
          ? <button className="button button-secondary" onClick={onNavigateBatch}>{UI_STRINGS[lang].addBatch}</button>
          : <button className="button button-secondary" onClick={() => onAdd(tab === "fixed" ? "Fixed" : "Batch")}><Plus size={16} /> {tab === "fixed" ? t.addFixed : t.addBatch}</button>}
      </div> : <div className="records-surface">
        <div className="desktop-table-scroll"><table className="records-table"><thead><tr>
          {REGISTER_DEFINITIONS.expense.summaryKeys.map(key => <th key={key}>{labelFor("expense", key, lang)}</th>)}
          <th>{UI_STRINGS[lang].actionsHeading}</th>
        </tr></thead><tbody>{selected.map(row => <RecordRows key={row.id} lang={lang} type="expense" record={row} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />)}</tbody></table></div>
        <div className="mobile-record-list">{selected.map(row => <RecordCard key={row.id} lang={lang} type="expense" record={row} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />)}</div>
      </div>}
    </>}
    {tab === "setup" && <section className="panel summary-panel">
      <div className="panel-heading"><h2>{t.categories}</h2></div><p className="expense-muted">{t.setupHelp}</p>
      {(["Fixed", "Batch"] as const).map(scope => <div key={scope} className="expense-category-group">
        <h3>{scope === "Fixed" ? t.fixed : t.batch}</h3>
        <div className="summary-table">
          {(scope === "Fixed" ? FIXED_EXPENSE_CATEGORIES : BATCH_EXPENSE_CATEGORIES).map(name =>
            <SummaryRow key={name} label={translateOption(name, lang)} value={t.builtIn} />)}
          {categories.filter(row => row.data.expenseScope === scope).map(row => <div className="summary-row" key={row.id}>
            <span>{String(row.data.categoryName)} · {t.custom}</span>
            <div className="row-actions">
              <button className="small-icon-button" aria-label={UI_STRINGS[lang].editRecord} onClick={() => onEdit(row)}><Pencil size={15} /></button>
              <button className="small-icon-button danger-icon" aria-label={UI_STRINGS[lang].deleteRecord} onClick={() => onDelete(row)}><X size={16} /></button>
            </div>
          </div>)}
        </div>
      </div>)}
    </section>}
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

function DashboardNotes({ lang }: { lang: Lang }) {
  const s = UI_STRINGS[lang];
  return <div className="notice-card"><div className="notice-icon"><BookOpen size={18} /></div><div><strong>{s.noticeTitle}</strong><p>{s.noticeBody}</p></div><a href="#tracker-notes" onClick={event => { event.preventDefault(); document.querySelector<HTMLButtonElement>("[data-guide-link]")?.click(); }}>{s.readNotes} <span>→</span></a></div>;
}

function RegisterPage({ lang, localMode, type, records, batches, allRecords, searchText, onSearch, batchFilter, onBatchFilter, onAdd, onEdit, onDelete }: {
  lang: Lang;
  localMode: boolean;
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
  const s = UI_STRINGS[lang];
  const definition = REGISTER_DEFINITIONS[type];
  const display = getRegisterDisplay(type, definition, lang);
  const filtered = records.filter(record => {
    const matchesBatch = type === "batch" || type === "asset" || !batchFilter || record.batchId === batchFilter;
    const searchable = [record.recordDate ?? "", ...Object.values(record.data).map(value => String(value))].join(" ").toLowerCase();
    return matchesBatch && (!searchText.trim() || searchable.includes(searchText.trim().toLowerCase()));
  });
  const latest = records.reduce<string>((date, row) => (row.recordDate ?? "") > date ? row.recordDate! : date, "");
  const batchCount = new Set(records.map(row => row.batchId).filter(Boolean)).size;
  const metricKey: Partial<Record<RecordType, string>> = {
    batch: "chicksPlaced", dailyLog: "feedUsedKg", feedStock: "quantityInKg",
    mortality: "numberOfBirds", sale: "netAmount", asset: "totalCostTaka", expense: "totalAmount",
  };
  const key = metricKey[type];
  const stats = [
    { label: lang === "bn" ? "মোট রেকর্ড" : "Total records", value: new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-BD").format(records.length) },
    { label: lang === "bn" ? "ব্যাচ" : "Batches", value: new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-BD").format(batchCount) },
    ...(key ? [{ label: labelFor(type, key, lang), value: showValue(key, records.some(row => row.data[key] !== undefined) ? amount(records.map(row => row.data), key) : undefined, lang) }] : []),
    { label: lang === "bn" ? "সর্বশেষ তারিখ" : "Latest date", value: showValue("date", latest, lang) },
  ];

  return <section className="page-content">
    <div className="page-heading">
      <div><p className="eyebrow">{s.registerEyebrow}</p><h1>{display.title}</h1><p className="page-subtitle">{display.description}</p></div>
      <button className="button button-primary add-record-button" onClick={onAdd}><Plus size={17} /> {s.addRecord}</button>
    </div>
    <div className="register-stats">{stats.map(stat => <div className="register-stat" key={stat.label}><span>{stat.label}</span><strong>{stat.value}</strong></div>)}</div>
    <div className="register-toolbar">
      <label className="search-box"><Search size={17} /><input value={searchText} onChange={event => onSearch(event.target.value)} placeholder={`${s.searchPlaceholder} ${display.navLabel.toLowerCase()}…`} aria-label={`${s.searchPlaceholder} ${display.navLabel}`} /><kbd>⌕</kbd></label>
      {type !== "batch" && type !== "asset" && <label className="filter-select"><span>{s.batchLabel}</span><select value={batchFilter} onChange={event => onBatchFilter(event.target.value)}><option value="">{s.allBatches}</option>{batches.map(batch => <option key={batch.id} value={batch.batchId}>{batch.batchId}</option>)}</select></label>}
      {(searchText || batchFilter) && <button type="button" className="text-button" onClick={() => { onSearch(""); onBatchFilter(""); }}>{lang === "bn" ? "মুছুন" : "Clear filters"}</button>}
      <div className="record-count">{new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(filtered.length)} {filtered.length === 1 ? s.recordSingular : s.recordPlural}</div>
    </div>

    {filtered.length === 0 ? (
      <div className="empty-register"><div className="empty-symbol"><ClipboardList size={24} /></div><h2>{records.length ? s.noMatchingRecords : s.noEntriesYet}</h2><p>{records.length ? s.tryDifferentFilter : s.entriesAppearHere}</p>{!records.length && <button className="button button-secondary" onClick={onAdd}><Plus size={16} /> {s.addFirstRecord}</button>}</div>
    ) : (
      <div className="records-surface">
        <div className="desktop-table-scroll"><table className="records-table"><thead><tr>{definition.summaryKeys.map(key => <th key={key}>{labelFor(type, key, lang)}</th>)}<th className="actions-heading">{s.actionsHeading}</th></tr></thead><tbody>
          {filtered.map(record => <RecordRows key={record.id} lang={lang} type={type} record={record} onEdit={() => onEdit(record)} onDelete={() => onDelete(record)} />)}
        </tbody></table></div>
        <div className="mobile-record-list">{filtered.map(record => <RecordCard key={record.id} lang={lang} type={type} record={record} onEdit={() => onEdit(record)} onDelete={() => onDelete(record)} />)}</div>
      </div>
    )}
    <p className="register-footnote"><span className="status-dot" /> {localMode ? s.registerFootnoteLocal : s.registerFootnote}</p>
  </section>;
}

function RecordStatus({ type, record, lang }: { type: RecordType; record: FarmRecord; lang: Lang }) {
  const data = record.data;
  let tone = "neutral";
  let label = "";
  if (type === "expense") {
    const due = Number(data.outstandingTaka ?? 0);
    tone = due > 0 ? "due" : "paid";
    label = due > 0 ? (lang === "bn" ? "বকেয়া" : "Outstanding") : (lang === "bn" ? "পরিশোধিত" : "Paid");
  } else if (type === "sale") {
    const due = Number(data.amountDue ?? 0);
    tone = due > 0 ? "due" : "paid";
    label = due > 0 ? (lang === "bn" ? "পাওনা" : "Due") : (lang === "bn" ? "প্রাপ্ত" : "Settled");
  } else if (type === "health" && typeof data.withdrawalEndDate === "string" && data.withdrawalEndDate >= today()) {
    tone = "danger";
    label = lang === "bn" ? "বিরতি চলছে" : "Withdrawal active";
  }
  return label ? <span className={`status-pill ${tone}`}>{label}</span> : null;
}

function RecordRows({ lang, type, record, onEdit, onDelete }: { lang: Lang; type: RecordType; record: FarmRecord; onEdit: () => void; onDelete: () => void }) {
  const s = UI_STRINGS[lang];
  const definition = REGISTER_DEFINITIONS[type];
  return <>
    <tr className="record-main-row">
      {definition.summaryKeys.map(key => <td key={key} className={key === definition.summaryKeys[0] ? "primary-cell" : ""}>{showValue(key, record.data[key], lang)}</td>)}
      <td><div className="row-actions"><RecordStatus type={type} record={record} lang={lang} /><button className="small-icon-button" title={s.editRecord} aria-label={s.editRecord} onClick={onEdit}><Pencil size={15} /></button><button className="small-icon-button danger-icon" title={s.deleteRecord} aria-label={s.deleteRecord} onClick={onDelete}><X size={16} /></button></div></td>
    </tr>
    <tr className="record-details-row"><td colSpan={definition.summaryKeys.length + 1}><details><summary>{s.viewAllFields}</summary><div className="detail-grid">{definition.fields.filter(field => !field.computed || record.data[field.key] !== undefined).map(field => <div className="detail-item" key={field.key}><span>{getFieldDisplay(type, field, lang).label}</span><strong>{showValue(field.key, record.data[field.key], lang)}</strong></div>)}</div></details></td></tr>
  </>;
}

function RecordCard({ lang, type, record, onEdit, onDelete }: { lang: Lang; type: RecordType; record: FarmRecord; onEdit: () => void; onDelete: () => void }) {
  const s = UI_STRINGS[lang];
  const definition = REGISTER_DEFINITIONS[type];
  return <article className="record-card">
    <div className="record-card-top"><span className="record-card-date">{showValue(definition.summaryKeys[0], record.data[definition.summaryKeys[0]], lang)}</span><div className="row-actions"><RecordStatus type={type} record={record} lang={lang} /><button className="small-icon-button" title={s.editRecord} aria-label={s.editRecord} onClick={onEdit}><Pencil size={15} /></button><button className="small-icon-button danger-icon" title={s.deleteRecord} aria-label={s.deleteRecord} onClick={onDelete}><X size={16} /></button></div></div>
    <div className="record-card-summary">{definition.summaryKeys.slice(1).map(key => <div key={key}><span>{labelFor(type, key, lang)}</span><strong>{showValue(key, record.data[key], lang)}</strong></div>)}</div>
    <details><summary>{s.viewAllFields}</summary><div className="detail-grid">{definition.fields.filter(field => !field.computed || record.data[field.key] !== undefined).map(field => <div className="detail-item" key={field.key}><span>{getFieldDisplay(type, field, lang).label}</span><strong>{showValue(field.key, record.data[field.key], lang)}</strong></div>)}</div></details>
  </article>;
}

function TrackerGuide({ lang }: { lang: Lang }) {
  const s = UI_STRINGS[lang];
  return <section className="page-content guide-page" id="tracker-notes">
    <div className="page-heading"><div><p className="eyebrow">{s.guideEyebrow}</p><h1>{s.guideTitle}</h1><p className="page-subtitle">{s.guideSubtitle}</p></div></div>
    {lang === "bn" ? (
      <div className="guide-grid">
        {GUIDE_CARDS_BN.map(card => (
          <GuideCard key={card.number} number={card.number} title={card.title} text={card.text} />
        ))}
      </div>
    ) : (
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
    )}
    <div className="scope-note"><BookOpen size={19} /><p><strong>{s.scopeNoteTitle}</strong><br />{s.scopeNoteBody}</p></div>
  </section>;
}

function GuideCard({ number, title, text }: { number: string; title: string; text: string }) {
  return <article className="guide-card"><span>{number}</span><div><h2>{title}</h2><p>{text}</p></div></article>;
}

function RecordEditor({ lang, type, record, initialDate, initialScope, batches, records, saving, onClose, onSave }: {
  lang: Lang;
  type: RecordType;
  record?: FarmRecord;
  initialDate?: string;
  initialScope?: "Fixed" | "Batch";
  batches: BatchChoice[];
  records: FarmRecord[];
  saving: boolean;
  onClose: () => void;
  onSave: (data: RecordDraft) => Promise<void>;
}) {
  const s = UI_STRINGS[lang];
  const definition = REGISTER_DEFINITIONS[type];
  const display = getRegisterDisplay(type, definition, lang);
  const dialogRef = useDialogFocus(true, onClose);
  const [values, setValues] = useState<RecordDraft>(() => {
    const initial: RecordDraft = {};
    for (const field of definition.fields) {
      if (field.computed) continue;
      const saved = record?.data[field.key];
      initial[field.key] = saved === undefined
        ? (field.kind === "date" && field.required ? (initialDate || today()) : "")
        : saved;
    }
    if (type === "expenseCategory" && !initial.expenseScope) initial.expenseScope = "Fixed";
    if (type === "expense") {
      initial.expenseScope = record ? expenseScope(record.data) : (initialScope ?? "Batch");
      initial.paid = record?.data.paid ?? "No";
      if (initial.expenseScope === "Fixed") initial.batchId = "";
    }
    if (type !== "batch" && type !== "expenseCategory" && !initial.batchId && batches[0] && !(type === "expense" && initial.expenseScope === "Fixed")) initial.batchId = batches[0].batchId;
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

  const setValue = (key: string, value: string | number) => setValues(current => {
    if (type === "expense" && key === "expenseScope") {
      return { ...current, expenseScope: value, batchId: value === "Fixed" ? "" : (batches[0]?.batchId ?? ""), category: "" };
    }
    return { ...current, [key]: value };
  });
  const scope = values.expenseScope === "Fixed" ? "Fixed" : "Batch";
  const categorySuggestions = Array.from(new Set([
    ...(scope === "Fixed" ? FIXED_EXPENSE_CATEGORIES : BATCH_EXPENSE_CATEGORIES),
    ...records.filter(row => row.recordType === "expenseCategory" && row.data.expenseScope === scope)
      .map(row => String(row.data.categoryName ?? "")).filter(Boolean),
  ]));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    try {
      await onSave(values);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save this record.");
    }
  };

  const visibleFields = definition.fields.filter(field => !(type === "expense" && field.key === "batchId" && scope === "Fixed"));
  const paymentFields = new Set(["paid", "amountPaidTaka", "dueDate", "paymentMethod", "receiptReference", "paymentDate", "cashReceivedTaka"]);
  const groups = [
    { name: lang === "bn" ? "মূল তথ্য" : "Entry details", fields: visibleFields.filter(field => !field.computed && field.kind !== "textarea" && !paymentFields.has(field.key)) },
    { name: lang === "bn" ? "পরিশোধের তথ্য" : "Payment details", fields: visibleFields.filter(field => !field.computed && field.kind !== "textarea" && paymentFields.has(field.key)) },
    { name: lang === "bn" ? "হিসাবের ফল" : "Calculated preview", fields: visibleFields.filter(field => field.computed) },
    { name: lang === "bn" ? "অতিরিক্ত তথ্য" : "Notes and observations", fields: visibleFields.filter(field => !field.computed && field.kind === "textarea") },
  ];
  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className="record-modal" role="dialog" aria-modal="true" aria-labelledby="record-modal-title">
      <div className="modal-header"><div><p className="eyebrow">{record ? s.editEntry : s.newEntry}</p><h2 id="record-modal-title">{record ? s.editPrefix : s.addPrefix}{display.title.toLowerCase()}</h2><p>{display.description}</p></div><button className="icon-button modal-close" aria-label={s.closeEditor} onClick={onClose}><X size={19} /></button></div>
      <form onSubmit={event => void submit(event)}>
        {groups.filter(group => group.fields.length > 0).map(group => <fieldset className="editor-group" key={group.name}>
          <legend>{group.name}</legend><div className="form-grid">{group.fields.map(field => <FieldInput
          key={field.key}
          lang={lang}
          type={type}
          field={type === "expense" && field.key === "batchId" ? { ...field, required: true } : field}
          suggestions={type === "expense" && field.key === "category" ? categorySuggestions : undefined}
          value={field.computed ? derived[field.key] : values[field.key]}
          disabled={field.computed || (type === "batch" && field.key === "batchId" && Boolean(record))}
          batchOptions={field.key === "batchId" && type !== "batch" ? batches : undefined}
          onChange={value => setValue(field.key, value)}
        />)}</div></fieldset>)}
        {type === "health" && <p className="form-caution"><HeartPulse size={16} /> {s.healthCaution}</p>}
        {type === "weightSample" && <p className="form-caution"><Scale size={16} /> {s.weightCaution}</p>}
        {type === "batch" && record && <p className="field-hint modal-hint">{s.batchIdLocked}</p>}
        {formError && <div className="form-error">{formError}</div>}
        <div className="modal-footer"><button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>{s.cancel}</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? s.saving : <><Check size={16} /> {s.saveRecord}</>}</button></div>
      </form>
    </section>
  </div>;
}

function enrichPreviewData(type: RecordType, values: FarmRecordData, feedBalance?: number): FarmRecordData {
  return deriveRecordData(type, values, feedBalance);
}

function FieldInput({ lang, type, field, value, disabled, batchOptions, suggestions, onChange }: {
  lang: Lang;
  type: RecordType;
  field: FieldDefinition;
  value: unknown;
  disabled: boolean;
  batchOptions?: BatchChoice[];
  suggestions?: string[];
  onChange: (value: string | number) => void;
}) {
  const s = UI_STRINGS[lang];
  const fieldDisplay = getFieldDisplay(type, field, lang);
  const id = `record-${field.key}`;
  const valueString = value === undefined || value === null ? "" : String(value);
  const required = Boolean(field.required);
  const className = `form-control${disabled ? " is-computed" : ""}`;

  return <div className={`form-field${field.kind === "textarea" ? " field-wide" : ""}`}>
    <label htmlFor={id}>{fieldDisplay.label}{required && <span className="required-mark"> *</span>}</label>
    {field.kind === "textarea" ? (
      <textarea id={id} className={className} value={valueString} onChange={event => onChange(event.target.value)} required={required} rows={3} disabled={disabled} placeholder={field.placeholder} />
    ) : field.kind === "select" ? (
      <select id={id} className={className} value={valueString} onChange={event => onChange(event.target.value)} required={required} disabled={disabled}>
        <option value="">{field.key === "batchId" ? s.selectBatch : s.selectPlaceholder}</option>
        {batchOptions ? batchOptions.map(batch => <option key={batch.id} value={batch.batchId}>{batch.name}</option>) : field.options?.map(option => <option value={option} key={option}>{translateOption(option, lang)}</option>)}
      </select>
    ) : (
      <input id={id} list={suggestions ? `${id}-options` : undefined} className={className} type={field.kind === "number" ? "number" : field.kind === "date" ? "date" : "text"} value={valueString} onChange={event => onChange(field.kind === "number" && event.target.value !== "" ? Number(event.target.value) : event.target.value)} required={required} disabled={disabled} min={field.kind === "number" ? "0" : undefined} step={field.kind === "number" ? field.step ?? "any" : undefined} placeholder={field.placeholder} />
    )}
    {suggestions && <datalist id={`${id}-options`}>{suggestions.map(option => <option key={option} value={option}>{translateOption(option, lang)}</option>)}</datalist>}
    {fieldDisplay.help && <small className="field-hint">{fieldDisplay.help}</small>}
    {disabled && field.computed && <small className="computed-label">{s.calculated}</small>}
  </div>;
}
