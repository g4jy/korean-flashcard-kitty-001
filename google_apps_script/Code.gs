/**
 * Google Apps Script endpoint for Korean flashcard exports.
 *
 * Deploy as:
 * - Web app
 * - Execute as: Me
 * - Who has access: Anyone with the link
 *
 * Then paste the Web App URL into flashcards/config.js:
 * window.FLASHCARD_EXPORT_ENDPOINT = "https://script.google.com/macros/s/.../exec";
 */

const SPREADSHEET_ID = ""; // Optional. Leave blank to create/use a spreadsheet named below.
const SPREADSHEET_NAME = "korean-flashcard-kitty-001 exports";
const NOTIFY_EMAIL = ""; // Optional. Put Jay's email here to receive export notices.

function doPost(e) {
  const payload = JSON.parse(e.postData.contents || "{}");
  const spreadsheet = getSpreadsheet_();
  const sheet = getSheet_(spreadsheet, "exports");
  const exportedAt = payload.exportedAt || new Date().toISOString();
  const summary = payload.summary || {};
  const rows = payload.rows || [];

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "received_at",
      "exported_at",
      "status",
      "korean",
      "english",
      "chapter",
      "korean_example",
      "english_example",
    ]);
  }

  const receivedAt = new Date();
  const values = rows.map((row) => [
    receivedAt,
    exportedAt,
    row.status || "",
    row.korean || "",
    row.english || "",
    row.chapter || "",
    row.example_ko || "",
    row.example_en || "",
  ]);
  if (values.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, values.length, values[0].length).setValues(values);
  }

  if (NOTIFY_EMAIL) {
    MailApp.sendEmail(
      NOTIFY_EMAIL,
      "Korean flashcard export received",
      `Known: ${summary.known || 0}\nUnknown: ${summary.unknown || 0}\nUnchecked: ${summary.unchecked || 0}\nSpreadsheet: ${spreadsheet.getUrl()}`
    );
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, spreadsheetUrl: spreadsheet.getUrl() }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, message: "Flashcard export endpoint is live." }))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSpreadsheet_() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  const files = DriveApp.getFilesByName(SPREADSHEET_NAME);
  if (files.hasNext()) {
    return SpreadsheetApp.open(files.next());
  }
  return SpreadsheetApp.create(SPREADSHEET_NAME);
}

function getSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}
