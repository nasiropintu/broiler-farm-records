import {
  RECORD_TYPES,
  REGISTER_DEFINITIONS,
  validateExpenseData,
  type FarmRecord,
  type FarmRecordData,
  type RecordType,
} from "@shared/farmRecords";

const STORAGE_KEY = "shedline-farm-records-v1";

type StoredFarmRecord = Omit<FarmRecord, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

export function isLocalLedgerMode(): boolean {
  if (import.meta.env.VITE_STATIC_MODE === "true") {
    return true;
  }
  if (typeof window !== "undefined") {
    return !window.__MANUS_CONFIG__?.oauthPortalUrl;
  }
  return false;
}

function readStoredRecords(): StoredFarmRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredRecords(records: StoredFarmRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function toFarmRecord(row: StoredFarmRecord): FarmRecord {
  return {
    ...row,
    data: (row.data ?? {}) as FarmRecordData,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

function normalizeLocalRecordData(
  recordType: RecordType,
  raw: Record<string, unknown>,
): FarmRecordData {
  if (recordType === "expense") raw = { ...raw, expenseScope: raw.expenseScope || "Batch" };
  const definition = REGISTER_DEFINITIONS[recordType];
  const normalized: FarmRecordData = {};
  for (const field of definition.fields) {
    if (field.computed) continue;
    const rawValue = raw[field.key];
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      if (field.required) {
        throw new Error(`${field.label} is required.`);
      }
      continue;
    }
    if (field.kind === "number") {
      const value = Number(rawValue);
      if (!Number.isFinite(value) || value < 0) {
        throw new Error(`${field.label} must be a non-negative number.`);
      }
      normalized[field.key] = value;
      continue;
    }
    if (field.kind === "date") {
      if (typeof rawValue !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
        throw new Error(`${field.label} must be a valid date.`);
      }
      normalized[field.key] = rawValue;
      continue;
    }
    if (typeof rawValue !== "string") {
      throw new Error(`${field.label} must be text.`);
    }
    const value = rawValue.trim();
    if (!value && field.required) {
      throw new Error(`${field.label} is required.`);
    }
    if (field.kind === "select" && field.options && !field.options.includes(value)) {
      throw new Error(`Choose a valid ${field.label.toLowerCase()}.`);
    }
    if (value) {
      normalized[field.key] = value;
    }
  }
  return normalized;
}

export function listLocalRecords(): FarmRecord[] {
  return readStoredRecords()
    .map(toFarmRecord)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id);
}

export function saveLocalRecord(input: {
  id?: number;
  recordType: RecordType;
  data: Record<string, unknown>;
}): { id: number; success: true } {
  const rows = readStoredRecords();
  const data = normalizeLocalRecordData(input.recordType, input.data);
  if (input.recordType === "expense") {
    const error = validateExpenseData(data);
    if (error) throw new Error(error);
  }
  const batchId = typeof data.batchId === "string" ? data.batchId : null;
  const dateValue = data[REGISTER_DEFINITIONS[input.recordType].dateKey];
  const recordDate = typeof dateValue === "string" ? dateValue : null;

  if (input.recordType === "batch") {
    if (!batchId) {
      throw new Error("Batch ID is required.");
    }
    const duplicate = rows.find(
      row => row.recordType === "batch" && row.batchId === batchId,
    );
    if (duplicate && duplicate.id !== input.id) {
      throw new Error("That Batch ID is already in use.");
    }
  } else if (batchId) {
    const batchExists = rows.some(
      row => row.recordType === "batch" && row.batchId === batchId,
    );
    if (!batchExists) {
      throw new Error("Choose a Batch ID from your batch register first.");
    }
  }

  const now = new Date().toISOString();

  if (input.id !== undefined) {
    const index = rows.findIndex(row => row.id === input.id);
    if (index === -1) {
      throw new Error("Record not found.");
    }
    const old = rows[index];
    if (old.recordType !== input.recordType) {
      throw new Error("A record type cannot be changed.");
    }
    if (input.recordType === "batch" && old.batchId !== batchId && old.batchId) {
      const hasLinked = rows.some(
        row => row.batchId === old.batchId && row.recordType !== "batch",
      );
      if (hasLinked) {
        throw new Error("This Batch ID already links records and cannot be changed.");
      }
    }
    rows[index] = {
      ...old,
      batchId,
      recordDate,
      data,
      updatedAt: now,
    };
    writeStoredRecords(rows);
    return { id: input.id, success: true };
  }

  const nextId = rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
  rows.unshift({
    id: nextId,
    ownerId: 0,
    recordType: input.recordType,
    batchId,
    recordDate,
    data,
    createdAt: now,
    updatedAt: now,
  });
  writeStoredRecords(rows);
  return { id: nextId, success: true };
}

export function removeLocalRecord(id: number): { success: true } {
  const rows = readStoredRecords();
  const existing = rows.find(row => row.id === id);
  if (!existing) {
    throw new Error("Record not found.");
  }
  if (existing.recordType === "batch" && existing.batchId) {
    const hasLinked = rows.some(
      row => row.batchId === existing.batchId && row.recordType !== "batch",
    );
    if (hasLinked) {
      throw new Error(
        "This batch has linked records. Remove those records before deleting the batch.",
      );
    }
  }
  writeStoredRecords(rows.filter(row => row.id !== id));
  return { success: true };
}

export function exportLocalRecordsJson(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      records: readStoredRecords(),
    },
    null,
    2,
  );
}

export function importLocalRecordsJson(rawJson: string): number {
  const parsed = JSON.parse(rawJson) as { records?: unknown } | unknown[];
  const rawList = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray(parsed.records)
      ? parsed.records
      : null;
  if (!rawList) {
    throw new Error("Invalid backup file format.");
  }

  const validTypes = new Set<string>(RECORD_TYPES);
  const sanitized: StoredFarmRecord[] = [];
  let nextId = 1;

  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.recordType !== "string" || !validTypes.has(candidate.recordType)) {
      continue;
    }
    const recordType = candidate.recordType as RecordType;
    const data = normalizeLocalRecordData(
      recordType,
      (candidate.data && typeof candidate.data === "object"
        ? candidate.data
        : {}) as Record<string, unknown>,
    );
    if (recordType === "expense") {
      const error = validateExpenseData(data);
      if (error) throw new Error(error);
    }
    const batchId = typeof data.batchId === "string" ? data.batchId : null;
    const dateValue = data[REGISTER_DEFINITIONS[recordType].dateKey];
    const recordDate = typeof dateValue === "string" ? dateValue : null;
    const now = new Date().toISOString();
    sanitized.push({
      id: nextId++,
      ownerId: 0,
      recordType,
      batchId,
      recordDate,
      data,
      createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : now,
      updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : now,
    });
  }

  writeStoredRecords(sanitized);
  return sanitized.length;
}
