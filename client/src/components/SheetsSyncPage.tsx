import { useState } from "react";
import { AlertCircle, Check, CheckCircle2, CircleDot, CloudUpload, Copy, ExternalLink, LoaderCircle, Sheet } from "lucide-react";
import { toast } from "sonner";
import type { FarmRecord } from "@shared/farmRecords";
import type { Lang } from "@/lib/i18n";
import { isSheetsEndpoint, loadSheetsSettings, saveSheetsSettings, syncToSheets } from "@/lib/sheetsSync";

export function SheetsSyncPage({ lang, records }: { lang: Lang; records: FarmRecord[] }) {
  const bn = lang === "bn";
  const [settings, setSettings] = useState(loadSheetsSettings);
  const [batch, setBatch] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [settingsDirty, setSettingsDirty] = useState(false);
  const batches = records.filter(row => row.recordType === "batch" && typeof row.data.batchId === "string");
  const selected = batch ? records.filter(row => row.batchId === batch || (row.recordType === "batch" && row.data.batchId === batch)) : records;
  const scriptUrl = `${import.meta.env.BASE_URL}google-sheets-sync.gs`;
  const save = () => {
    if (!isSheetsEndpoint(settings.endpoint) || !settings.deviceId.trim() || settings.deviceId.trim().length > 80 ||
      !settings.recorderId.trim() || settings.recorderId.trim().length > 80 ||
      !settings.recorderName.trim() || settings.recorderName.trim().length > 120) {
      setError(bn
        ? "সঠিক ওয়েব অ্যাপ URL, ডিভাইস আইডি, রেকর্ডার আইডি এবং রেকর্ডারের নাম দিন।"
        : "Enter a valid web app URL, device ID, recorder ID and recorder name.");
      return false;
    }
    const cleaned = {
      ...settings,
      endpoint: settings.endpoint.trim(),
      deviceId: settings.deviceId.trim(),
      recorderId: settings.recorderId.trim(),
      recorderName: settings.recorderName.trim(),
    };
    try {
      saveSheetsSettings(cleaned);
      setSettings(cleaned);
      setSettingsDirty(false);
      setError("");
      return true;
    } catch {
      setError(bn ? "সেটিংস সংরক্ষণ করা যায়নি।" : "Could not save settings on this device.");
      return false;
    }
  };
  const sync = async () => {
    if (!save() || !selected.length) return;
    setBusy(true);
    setProgress(0);
    setError("");
    try {
      await syncToSheets(settings, selected, setProgress);
      const updated = {
        ...settings,
        endpoint: settings.endpoint.trim(),
        deviceId: settings.deviceId.trim(),
        recorderId: settings.recorderId.trim(),
        recorderName: settings.recorderName.trim(),
        lastSync: new Date().toISOString(),
      };
      saveSheetsSettings(updated);
      setSettings(updated);
      toast.success(bn ? "Google Sheets-এ পাঠানো হয়েছে" : "Synced to Google Sheets");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (bn ? "সিঙ্ক করা যায়নি।" : "Sync failed."));
    } finally {
      setBusy(false);
    }
  };
  const copyScript = async () => {
    try {
      const response = await fetch(scriptUrl);
      if (!response.ok) throw new Error();
      await navigator.clipboard.writeText(await response.text());
      toast.success(bn ? "স্ক্রিপ্ট কপি হয়েছে" : "Script copied");
    } catch {
      setError(bn ? "স্ক্রিপ্ট খুলে কপি করুন।" : "Could not copy. Open the script file and copy its contents.");
    }
  };
  const status = busy
    ? { kind: "syncing", Icon: LoaderCircle, text: bn ? `সিঙ্ক হচ্ছে · ${progress} / ${selected.length}` : `Syncing · ${progress} / ${selected.length}` }
    : error
      ? { kind: "error", Icon: AlertCircle, text: bn ? "সিঙ্ক ব্যর্থ" : "Sync failed" }
      : settingsDirty
        ? { kind: "unsaved", Icon: CircleDot, text: bn ? "সেটিংসে অসংরক্ষিত পরিবর্তন" : "Settings have unsaved changes" }
        : !isSheetsEndpoint(settings.endpoint) || !settings.recorderId.trim() || !settings.recorderName.trim()
          ? { kind: "setup", Icon: CircleDot, text: bn ? "সেটআপ সম্পূর্ণ করুন" : "Setup required" }
          : settings.lastSync
            ? { kind: "success", Icon: CheckCircle2, text: `${bn ? "সর্বশেষ সফল সিঙ্ক" : "Last successful sync"} · ${new Date(settings.lastSync).toLocaleString(bn ? "bn-BD" : "en-GB")}` }
            : { kind: "ready", Icon: CircleDot, text: bn ? "সিঙ্কের জন্য প্রস্তুত" : "Ready to sync" };
  const StatusIcon = status.Icon;
  const pct = selected.length ? Math.min(100, Math.round((progress / selected.length) * 100)) : 0;
  const steps = bn
    ? [
        "একটি Google Sheet তৈরি করুন। এর URL থেকে spreadsheet ID কপি করুন।",
        "Extensions → Apps Script খুলে নিচের স্ক্রিপ্ট পেস্ট করুন। SPREADSHEET_ID-তে ID বসান।",
        "Deploy → New deployment → Web app নির্বাচন করে deploy করুন। Execute as: Me, access: Anyone নির্বাচন করুন।",
        "পাওয়া /exec URL উপরে দিন, তারপর সিঙ্ক করুন।",
        "প্রতিটি অবদানকারীর আলাদা রেকর্ডার আইডি ও নাম দিন।",
      ]
    : [
        "Create a Google Sheet and copy its spreadsheet ID from the URL.",
        "Open Extensions → Apps Script. Paste the script below and replace SPREADSHEET_ID with your sheet ID.",
        "Choose Deploy → New deployment → Web app. Set Execute as to Me and access to Anyone, then deploy.",
        "Paste the resulting /exec URL above, save settings and sync.",
        "Each contributor should enter their own recorder ID and name.",
      ];
  return <section className="page-content sheets-page">
    <div className="page-heading"><div>
      <p className="eyebrow">{bn ? "ডেটা সংযোগ" : "DATA CONNECTION"}</p>
      <h1>Google Sheets {bn ? "সিঙ্ক" : "sync"}</h1>
      <p className="page-subtitle">{bn ? "একাধিক অবদানকারীর রেকর্ডার পরিচয়সহ ব্যাচের রেকর্ড শিটে পাঠান।" : "Send batch records to a shared sheet with each contributor’s recorder details."}</p>
    </div></div>
    <div className="sheets-deck">
    <section className="panel summary-panel sheets-panel">
      <div className="panel-heading"><div><p className="eyebrow">{bn ? "সংযোগ" : "ENDPOINT & IDENTITY"}</p><h2>{bn ? "সংযোগ সেটআপ" : "Connection setup"}</h2></div><span className="panel-icon tone-brand-icon"><Sheet size={18} /></span></div>
      <div className="form-grid">
        <label className="form-field field-wide">{bn ? "Apps Script ওয়েব অ্যাপ URL" : "Apps Script web app URL"}
          <input className="form-control" disabled={busy} value={settings.endpoint} onChange={e => { setSettings({ ...settings, endpoint: e.target.value }); setSettingsDirty(true); setError(""); }} placeholder="https://script.google.com/macros/s/…/exec" />
        </label>
        <label className="form-field">{bn ? "ডিভাইস আইডি" : "Device ID"}
          <input className="form-control num" disabled={busy} value={settings.deviceId} maxLength={80} onChange={e => { setSettings({ ...settings, deviceId: e.target.value }); setSettingsDirty(true); setError(""); }} />
        </label>
        <label className="form-field">{bn ? "রেকর্ডার আইডি" : "Recorder ID"}
          <input className="form-control num" disabled={busy} value={settings.recorderId} maxLength={80} onChange={e => { setSettings({ ...settings, recorderId: e.target.value }); setSettingsDirty(true); setError(""); }} placeholder={bn ? "যেমন: REC-001" : "e.g. REC-001"} />
        </label>
        <label className="form-field field-wide">{bn ? "রেকর্ডারের নাম" : "Recorder name"}
          <input className="form-control" disabled={busy} value={settings.recorderName} maxLength={120} onChange={e => { setSettings({ ...settings, recorderName: e.target.value }); setSettingsDirty(true); setError(""); }} placeholder={bn ? "যেমন: আব্দুল করিম" : "e.g. Alex Rahman"} />
        </label>
      </div>
      <p className="expense-muted">{bn ? "ডিভাইস আইডি সিঙ্ক উৎস চিহ্নিত করে। রেকর্ডার আইডি ও নাম প্রতিটি জমা দেওয়া রেকর্ডে লেখা হয়। একাধিক ব্যক্তি একই ব্যাচে অবদান রাখতে পারেন।" : "The device ID identifies the sync source. Recorder ID and name are written on every submitted row. Different people can contribute to the same batch."}</p>
      <div className="sheets-action-row">
        <button className="button button-secondary" disabled={busy} onClick={() => { if (save()) toast.success(bn ? "সেটিংস সংরক্ষিত" : "Settings saved"); }}><Check size={16} /> {bn ? "সেটিংস সংরক্ষণ" : "Save settings"}</button>
      </div>
    </section>
    <section className="panel summary-panel sheets-panel">
      <div className="panel-heading"><div><p className="eyebrow">{bn ? "আউটবাউন্ড সিঙ্ক" : "OUTBOUND SYNC"}</p><h2>{bn ? "রেকর্ড পাঠান" : "Send records"}</h2></div><span className="panel-icon tone-copper-icon"><CloudUpload size={18} /></span></div>
      <label className="form-field">{bn ? "ব্যাচ ফিল্টার" : "Batch scope"}
        <select className="form-control" disabled={busy} value={batch} onChange={e => setBatch(e.target.value)}>
          <option value="">{bn ? "সব রেকর্ড" : "All records"}</option>
          {batches.map(row => <option key={row.id} value={String(row.data.batchId)}>{String(row.data.batchId)}</option>)}
        </select>
      </label>
      <div className="sheets-sync-meta">
        <div><span>{bn ? "পাঠানোর জন্য প্রস্তুত" : "Ready to sync"}</span><strong>{selected.length}</strong></div>
        <span className="batch-badge"><span className="status-dot" />{batch || (bn ? "সব ব্যাচ" : "All batches")}</span>
      </div>
      {busy && <div className="sheets-sync-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>}
      <button className="button button-primary sheets-sync-btn" disabled={busy || !selected.length} onClick={() => void sync()}><CloudUpload size={17} /> {busy ? `${progress} / ${selected.length}` : (bn ? "Google Sheets-এ পাঠান" : "Sync to Google Sheets")}</button>
      <div className={`sheets-status status-${status.kind}`} role={error ? "alert" : "status"} aria-live="polite">
        <StatusIcon size={17} className={busy ? "sheets-status-spin" : ""} />
        <span>{status.text}</span>
      </div>
      {error && <p className="form-error sheets-error">{error}</p>}
      <p className="accounting-note">{bn ? "এটি একমুখী সিঙ্ক। একই রেকর্ড আপডেট হয়। অ্যাপ থেকে মুছলে শিট থেকে মুছবে না।" : "One-way sync updates matching rows. Deleting a record in the app leaves its sheet row in place."}</p>
    </section>
    </div>
    <section className="panel summary-panel sheets-panel">
      <div className="panel-heading"><div><p className="eyebrow">{bn ? "দ্রুত গাইড" : "DEPLOYMENT GUIDE"}</p><h2>{bn ? "Google Sheets প্রস্তুত করুন" : "Set up Google Sheets"}</h2></div>
        <div className="row-actions sheets-actions">
          <button className="button button-secondary" onClick={() => void copyScript()}><Copy size={15} /> {bn ? "স্ক্রিপ্ট কপি" : "Copy script"}</button>
          <a className="button button-quiet" href={scriptUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /> {bn ? "স্ক্রিপ্ট দেখুন" : "View script"}</a>
        </div>
      </div>
      <ol className="sheets-steps-grid">{steps.map((text, index) => <li key={index} className="sheets-step-card"><span className="sheets-step-num">{String(index + 1).padStart(2, "0")}</span><p>{text}</p></li>)}</ol>
      <p className="accounting-note">{bn ? "এই সেটআপে গোপন কী নেই। URL পাওয়া যে কেউ শিটে লিখতে পারে, তাই কেবল অনুমোদিত অবদানকারীদের URL দিন।" : "This setup uses no secret key. Anyone with the URL can write to the sheet, so share it only with intended contributors."}</p>
    </section>
  </section>;
}
