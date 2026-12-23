// Paste the spreadsheet ID from its URL between the two slashes around /edit.
const SPREADSHEET_ID = "PASTE_SPREADSHEET_ID";
const SHEET_NAME = "Shedline Records";
const BASE_COLUMNS = ["Device ID", "Record key", "Batch ID", "Record type", "Record date", "Updated at"];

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
    const headers = values[0].some(function(value) { return value !== ""; })
      ? values[0].map(String) : BASE_COLUMNS.slice();
    if (BASE_COLUMNS.some(function(name, index) { return headers[index] !== name; })) {
      throw new Error("The Shedline Records header has been changed.");
    }
    payload.rows.forEach(function(row) {
      Object.keys(row.data).forEach(function(key) {
        const column = "data." + key;
        if (headers.indexOf(column) < 0) headers.push(column);
      });
    });
    const rows = values.length > 1 ? values.slice(1) : [];
    const index = new Map();
    rows.forEach(function(row, position) {
      index.set(JSON.stringify([String(row[0]), String(row[1])]), position);
    });
    payload.rows.forEach(function(row) {
      const key = JSON.stringify([payload.deviceId, row.recordKey]);
      const position = index.get(key);
      if (position !== undefined && String(rows[position][5] || "") > row.updatedAt) return;
      const output = [payload.deviceId, row.recordKey, row.batchId || "", row.recordType,
        row.recordDate || "", row.updatedAt];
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
