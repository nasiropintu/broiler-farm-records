import { useState } from "react";
import { AlertCircle, Check, CheckCircle2, CircleDot, CloudUpload, Copy, LoaderCircle, Sheet } from "lucide-react";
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
    if (!isSheetsEndpoint(settings.endpoint) || !settings.deviceId.trim() || settings.deviceId.trim().length > 80) {
      setError(bn ? "সঠিক ওয়েব অ্যাপ URL ও ডিভাইস আইডি দিন।" : "Enter a valid web app URL and a device ID of up to 80 characters.");
      return false;
    }
    const cleaned = { ...settings, endpoint: settings.endpoint.trim(), deviceId: settings.deviceId.trim() };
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
      const updated = { ...settings, endpoint: settings.endpoint.trim(), deviceId: settings.deviceId.trim(), lastSync: new Date().toISOString() };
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
        : !isSheetsEndpoint(settings.endpoint)
          ? { kind: "setup", Icon: CircleDot, text: bn ? "সেটআপ সম্পূর্ণ করুন" : "Setup required" }
          : settings.lastSync
            ? { kind: "success", Icon: CheckCircle2, text: `${bn ? "সর্বশেষ সফল সিঙ্ক" : "Last successful sync"} · ${new Date(settings.lastSync).toLocaleString(bn ? "bn-BD" : "en-GB")}` }
            : { kind: "ready", Icon: CircleDot, text: bn ? "সিঙ্কের জন্য প্রস্তুত" : "Ready to sync" };
  const StatusIcon = status.Icon;
  return <section className="page-content sheets-page">
    <div className="page-heading"><div>
      <p className="eyebrow">{bn ? "ডেটা সংযোগ" : "DATA CONNECTION"}</p>
      <h1>Google Sheets {bn ? "সিঙ্ক" : "sync"}</h1>
      <p className="page-subtitle">{bn ? "ডিভাইস ও ব্যাচ আইডি অনুযায়ী রেকর্ড শিটে পাঠান।" : "Send records to a spreadsheet with device and batch IDs."}</p>
    </div></div>
    <section className="panel summary-panel sheets-panel">
      <div className="panel-heading"><h2>{bn ? "সংযোগ সেটআপ" : "Connection setup"}</h2><span className="panel-icon"><Sheet size={18} /></span></div>
      <div className="form-grid">
        <label className="form-field field-wide">{bn ? "Apps Script ওয়েব অ্যাপ URL" : "Apps Script web app URL"}
          <input className="form-control" disabled={busy} value={settings.endpoint} onChange={e => { setSettings({ ...settings, endpoint: e.target.value }); setSettingsDirty(true); setError(""); }} placeholder="https://script.google.com/macros/s/…/exec" />
        </label>
        <label className="form-field">{bn ? "ডিভাইস আইডি" : "Device ID"}
          <input className="form-control" disabled={busy} value={settings.deviceId} maxLength={80} onChange={e => { setSettings({ ...settings, deviceId: e.target.value }); setSettingsDirty(true); setError(""); }} />
        </label>
      </div>
      <p className="expense-muted">{bn ? "এই আইডি এই ব্রাউজারে থাকে। প্রতিটি ডিভাইসে আলাদা আইডি ব্যবহার করুন।" : "This ID stays in this browser. Use a different ID on each device."}</p>
      <button className="button button-secondary" disabled={busy} onClick={() => { if (save()) toast.success(bn ? "সেটিংস সংরক্ষিত" : "Settings saved"); }}><Check size={16} /> {bn ? "সেটিংস সংরক্ষণ" : "Save settings"}</button>
    </section>
    <section className="panel summary-panel sheets-panel">
      <div className="panel-heading"><h2>{bn ? "রেকর্ড পাঠান" : "Send records"}</h2></div>
      <div className="form-grid">
        <label className="form-field">{bn ? "ব্যাচ" : "Batch"}
          <select className="form-control" disabled={busy} value={batch} onChange={e => setBatch(e.target.value)}>
            <option value="">{bn ? "সব রেকর্ড" : "All records"}</option>
            {batches.map(row => <option key={row.id} value={String(row.data.batchId)}>{String(row.data.batchId)}</option>)}
          </select>
        </label>
      </div>
      <p className="expense-muted">{bn ? `${selected.length}টি রেকর্ড প্রস্তুত।` : `${selected.length} records ready to send.`}</p>
      <button className="button button-primary" disabled={busy || !selected.length} onClick={() => void sync()}><CloudUpload size={17} /> {busy ? `${progress} / ${selected.length}` : (bn ? "Google Sheets-এ পাঠান" : "Sync to Google Sheets")}</button>
      <div className={`sheets-status status-${status.kind}`} role={error ? "alert" : "status"} aria-live="polite">
        <StatusIcon size={17} className={busy ? "sheets-status-spin" : ""} />
        <span>{status.text}</span>
      </div>
      {error && <p className="form-error sheets-error">{error}</p>}
      <p className="expense-muted">{bn ? "এটি একমুখী সিঙ্ক। একই রেকর্ড আপডেট হয়। অ্যাপ থেকে মুছলে শিট থেকে মুছবে না।" : "One-way sync updates matching rows. Deleting a record in the app leaves its sheet row in place."}</p>
    </section>
    <section className="panel summary-panel sheets-panel">
      <div className="panel-heading"><h2>{bn ? "Google Sheets প্রস্তুত করুন" : "Set up Google Sheets"}</h2></div>
      <ol className="sheets-steps">
        <li>{bn ? "একটি Google Sheet তৈরি করুন। এর URL থেকে spreadsheet ID কপি করুন।" : "Create a Google Sheet and copy its spreadsheet ID from the URL."}</li>
        <li>{bn ? "Extensions → Apps Script খুলে নিচের স্ক্রিপ্ট পেস্ট করুন। SPREADSHEET_ID-তে ID বসান।" : "Open Extensions → Apps Script. Paste the script below and replace SPREADSHEET_ID with your sheet ID."}</li>
        <li>{bn ? "Deploy → New deployment → Web app নির্বাচন করে deploy করুন। Execute as: Me, access: Anyone নির্বাচন করুন।" : "Choose Deploy → New deployment → Web app. Set Execute as to Me and access to Anyone, then deploy."}</li>
        <li>{bn ? "পাওয়া /exec URL উপরে দিন, তারপর সিঙ্ক করুন।" : "Paste the resulting /exec URL above, save settings and sync."}</li>
      </ol>
      <div className="row-actions sheets-actions">
        <button className="button button-secondary" onClick={() => void copyScript()}><Copy size={16} /> {bn ? "স্ক্রিপ্ট কপি" : "Copy script"}</button>
        <a className="text-button" href={scriptUrl} target="_blank" rel="noreferrer">{bn ? "স্ক্রিপ্ট দেখুন" : "View script"}</a>
      </div>
      <p className="expense-muted">{bn ? "এই সেটআপে গোপন কী নেই। ওয়েব অ্যাপ URL পাওয়া যে কেউ শিটে লিখতে পারে।" : "This setup uses no secret key. Anyone with the web app URL can write to the sheet."}</p>
    </section>
  </section>;
}
