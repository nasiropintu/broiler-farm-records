import type { FarmRecord } from "@shared/farmRecords";

export type SheetsSettings = { endpoint: string; deviceId: string; recorderId: string; recorderName: string; lastSync: string };
const SETTINGS_KEY = "shedline-sheets-sync-v1";

function newDeviceId() {
  const id = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `device-${id.slice(0, 12)}`;
}

export function loadSheetsSettings(): SheetsSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") as Partial<SheetsSettings>;
    const deviceId = saved.deviceId || newDeviceId();
    return {
      endpoint: saved.endpoint ?? "",
      deviceId,
      recorderId: saved.recorderId || `recorder-${deviceId.slice(-8)}`,
      recorderName: saved.recorderName ?? "",
      lastSync: saved.lastSync ?? "",
    };
  } catch {
    const deviceId = newDeviceId();
    return { endpoint: "", deviceId, recorderId: `recorder-${deviceId.slice(-8)}`, recorderName: "", lastSync: "" };
  }
}

export function saveSheetsSettings(settings: SheetsSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function isSheetsEndpoint(value: string) {
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?.*)?$/.test(value.trim());
}

export function sheetsRow(record: FarmRecord) {
  return {
    recordKey: `${record.id}:${record.createdAt.toISOString()}`,
    batchId: record.batchId ?? (typeof record.data.batchId === "string" ? record.data.batchId : ""),
    recordType: record.recordType,
    recordDate: record.recordDate ?? "",
    updatedAt: record.updatedAt.toISOString(),
    data: record.data,
  };
}

export async function syncToSheets(
  settings: SheetsSettings,
  records: FarmRecord[],
  onProgress: (count: number) => void,
) {
  const endpoint = settings.endpoint.trim();
  const deviceId = settings.deviceId.trim();
  const recorderId = settings.recorderId.trim();
  const recorderName = settings.recorderName.trim();
  if (!isSheetsEndpoint(endpoint)) throw new Error("Enter the deployed Apps Script /exec URL.");
  if (!deviceId || deviceId.length > 80) throw new Error("Enter a device ID of up to 80 characters.");
  if (!recorderId || recorderId.length > 80) throw new Error("Enter a recorder ID of up to 80 characters.");
  if (!recorderName || recorderName.length > 120) throw new Error("Enter a recorder name of up to 120 characters.");
  let written = 0;
  for (let start = 0; start < records.length; start += 100) {
    const rows = records.slice(start, start + 100).map(sheetsRow);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ version: 1, deviceId, recorderId, recorderName, rows }),
      redirect: "follow",
    });
    if (!response.ok) throw new Error(`Google Sheets returned HTTP ${response.status}.`);
    const result = await response.json() as { ok?: boolean; count?: number; error?: string };
    if (!result.ok || result.count !== rows.length) throw new Error(result.error || "The spreadsheet did not confirm the sync.");
    written += result.count;
    onProgress(written);
  }
  return written;
}
