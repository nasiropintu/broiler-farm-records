// Paste the spreadsheet ID from its URL between the two slashes around /edit.
const SPREADSHEET_ID = "1gJSqRsFQU8ZxPAtPI37d3mLNCuKHNug45xI0Ydhauck";
const SHEET_NAME = "Shedline Records";
const LEGACY_COLUMNS = ["Device ID", "Record key", "Batch ID", "Record type", "Record date", "Updated at"];
const BASE_COLUMNS = LEGACY_COLUMNS.concat(["Recorder ID", "Recorder name"]);

function jsonResponse(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(event) {
  let lock;
  try {
    const payload = JSON.parse(event.postData.contents);
    if (payload.version !== 1 || typeof payload.deviceId !== "string" ||
        !payload.deviceId.trim() || payload.deviceId.length > 80 ||
        typeof payload.recorderId !== "string" || !payload.recorderId.trim() || payload.recorderId.length > 80 ||
        typeof payload.recorderName !== "string" || !payload.recorderName.trim() || payload.recorderName.length > 120 ||
        !Array.isArray(payload.rows) || payload.rows.length > 100) {
      throw new Error("Invalid sync request.");
    }
    payload.rows.forEach(function(row) {
      if (!row || typeof row.recordKey !== "string" || !row.recordKey ||
          typeof row.recordType !== "string" || typeof row.updatedAt !== "string" ||
          !row.data || typeof row.data !== "object" || Array.isArray(row.data)) {
        throw new Error("Invalid record.");
      }
    });
    lock = LockService.getScriptLock();
    lock.waitLock(30000);
    const book = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    const values = sheet.getDataRange().getValues();
    let headers = values[0].some(function(value) { return value !== ""; })
      ? values[0].map(String) : BASE_COLUMNS.slice();
    const legacyHeader = LEGACY_COLUMNS.every(function(name, index) { return headers[index] === name; });
    let migrateRecorderColumns = false;
    if (legacyHeader && headers[LEGACY_COLUMNS.length] !== "Recorder ID") {
      headers.splice(LEGACY_COLUMNS.length, 0, "Recorder ID", "Recorder name");
      migrateRecorderColumns = true;
    } else if (legacyHeader && headers[LEGACY_COLUMNS.length] === "Recorder ID" &&
        headers[LEGACY_COLUMNS.length + 1] !== "Recorder name") {
      headers.splice(LEGACY_COLUMNS.length + 1, 0, "Recorder name");
      migrateRecorderColumns = true;
    }
    if (BASE_COLUMNS.some(function(name, index) { return headers[index] !== name; })) {
      throw new Error("The Shedline Records header has been changed.");
    }
    const rows = values.length > 1 ? values.slice(1).map(function(row) {
      const copy = migrateRecorderColumns
        ? row.slice(0, LEGACY_COLUMNS.length).concat(["", ""], row.slice(LEGACY_COLUMNS.length))
        : row.slice();
      while (copy.length < headers.length) copy.push("");
      return copy;
    }) : [];
    payload.rows.forEach(function(row) {
      Object.keys(row.data).forEach(function(key) {
        const column = "data." + key;
        if (headers.indexOf(column) < 0) headers.push(column);
      });
    });
    const index = new Map();
    rows.forEach(function(row, position) {
      index.set(JSON.stringify([String(row[0]), String(row[1])]), position);
    });
    payload.rows.forEach(function(row) {
      const key = JSON.stringify([payload.deviceId, row.recordKey]);
      const position = index.get(key);
      if (position !== undefined && String(rows[position][5] || "") > row.updatedAt) return;
      const output = [payload.deviceId, row.recordKey, row.batchId || "", row.recordType,
        row.recordDate || "", row.updatedAt, payload.recorderId, payload.recorderName];
      for (let i = BASE_COLUMNS.length; i < headers.length; i++) {
        const value = row.data[headers[i].slice(5)];
        output.push(typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? value : "");
      }
      if (position === undefined) {
        index.set(key, rows.length);
        rows.push(output);
      } else rows[position] = output;
    });
    // Keep text values as text when writing to spreadsheet cells.
    const literal = function(value) {
      return typeof value === "string" && value.charAt(0) === "=" ? "'" + value : value;
    };
    const output = [headers].concat(rows.map(function(row) {
      const padded = row.slice();
      while (padded.length < headers.length) padded.push("");
      return padded;
    })).map(function(row) { return row.map(literal); });
    if (sheet.getMaxColumns() < headers.length) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
    }
    if (sheet.getMaxRows() < output.length) {
      sheet.insertRowsAfter(sheet.getMaxRows(), output.length - sheet.getMaxRows());
    }
    sheet.getRange(1, 1, output.length, headers.length).setValues(output);
    sheet.setFrozenRows(1);
    return jsonResponse({ ok: true, count: payload.rows.length });
  } catch (error) {
    return jsonResponse({ ok: false, error: String(error.message || error) });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}
