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
 *
 * Optional script properties:
 * - SPREADSHEET_ID: existing Google Sheet ID. If blank, the script creates one sheet and stores its ID.
 * - NOTIFY_EMAIL: email address for lightweight submission notifications.
 */

const SPREADSHEET_NAME = "korean-flashcard-kitty-001 exports";
const GENERATED_SPREADSHEET_ID_PROPERTY = "GENERATED_SPREADSHEET_ID";

function doPost(e) {
  const receivedAt = new Date();
  const payload = parsePayload_(e);
  const spreadsheet = getSpreadsheet_();
  const submissionId = payload.submissionId || `${payload.studentKey || "student"}-${receivedAt.getTime()}`;
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  const summary = payload.summary || {};

  appendSubmission_(spreadsheet, receivedAt, submissionId, payload, summary, rows.length);
  appendRows_(spreadsheet, receivedAt, submissionId, rows);
  appendRaw_(spreadsheet, receivedAt, submissionId, payload);
  sendNotification_(spreadsheet, submissionId, payload, summary, rows.length);

  return json_({
    ok: true,
    submissionId,
    rowCount: rows.length,
  });
}

function doGet() {
  return json_({
    ok: true,
    message: "Flashcard export endpoint is live.",
    spreadsheetName: SPREADSHEET_NAME,
  });
}

function parsePayload_(e) {
  const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
  try {
    return JSON.parse(raw);
  } catch (error) {
    return {
      schemaVersion: "flashcard-export.invalid",
      parseError: String(error),
      raw,
      rows: [],
      summary: {},
    };
  }
}

function appendSubmission_(spreadsheet, receivedAt, submissionId, payload, summary, rowCount) {
  const sheet = getSheet_(spreadsheet, "submissions");
  ensureHeader_(sheet, [
    "received_at",
    "submission_id",
    "schema_version",
    "app_id",
    "app_version",
    "student_key",
    "deck_title",
    "exported_at",
    "known",
    "unknown",
    "unchecked",
    "mastered",
    "total",
    "row_count",
    "device_id",
    "timezone",
    "page_url",
    "user_agent",
  ]);
  sheet.appendRow([
    receivedAt,
    submissionId,
    payload.schemaVersion || "",
    payload.appId || "",
    payload.appVersion || "",
    payload.studentKey || "",
    payload.deckTitle || "",
    payload.exportedAt || "",
    summary.known || 0,
    summary.unknown || 0,
    summary.unchecked || 0,
    summary.mastered || 0,
    summary.total || rowCount,
    rowCount,
    payload.deviceId || "",
    payload.timezone || "",
    payload.pageUrl || "",
    payload.userAgent || "",
  ]);
}

function appendRows_(spreadsheet, receivedAt, submissionId, rows) {
  const sheet = getSheet_(spreadsheet, "rows");
  ensureHeader_(sheet, [
    "received_at",
    "submission_id",
    "no",
    "card_id",
    "status",
    "ko_to_en_known",
    "en_to_ko_known",
    "mastered",
    "last_reviewed_at",
    "last_action",
    "korean",
    "raw_term",
    "english",
    "part_of_speech",
    "chapter",
    "korean_example",
    "english_example",
    "source",
    "central_vocab_id",
    "central_topik_level",
    "fly_level",
  ]);
  if (!rows.length) return;
  const values = rows.map((row) => [
    receivedAt,
    submissionId,
    row.no || "",
    row.card_id || "",
    row.status || "",
    row.ko_to_en_known === true,
    row.en_to_ko_known === true,
    row.mastered === true,
    row.last_reviewed_at || "",
    row.last_action || "",
    row.korean || "",
    row.raw_term || "",
    row.english || "",
    row.part_of_speech || "",
    row.chapter || "",
    row.example_ko || "",
    row.example_en || "",
    row.source || "",
    row.central_vocab_id || "",
    row.central_topik_level || "",
    row.fly_level || "",
  ]);
  sheet.getRange(sheet.getLastRow() + 1, 1, values.length, values[0].length).setValues(values);
}

function appendRaw_(spreadsheet, receivedAt, submissionId, payload) {
  const sheet = getSheet_(spreadsheet, "raw_exports");
  ensureHeader_(sheet, ["received_at", "submission_id", "raw_json"]);
  sheet.appendRow([receivedAt, submissionId, JSON.stringify(payload)]);
}

function sendNotification_(spreadsheet, submissionId, payload, summary, rowCount) {
  const email = getScriptProperty_("NOTIFY_EMAIL", "");
  if (!email) return;
  MailApp.sendEmail(
    email,
    `Korean flashcard export received: ${payload.studentKey || "student"}`,
    [
      `Submission: ${submissionId}`,
      `Student key: ${payload.studentKey || ""}`,
      `Known: ${summary.known || 0}`,
      `Unknown: ${summary.unknown || 0}`,
      `Unchecked: ${summary.unchecked || 0}`,
      `Mastered: ${summary.mastered || 0}`,
      `Rows: ${rowCount}`,
      `Spreadsheet: ${spreadsheet.getUrl()}`,
    ].join("\n")
  );
}

function getSpreadsheet_() {
  const spreadsheetId =
    getScriptProperty_("SPREADSHEET_ID", "") ||
    getScriptProperty_(GENERATED_SPREADSHEET_ID_PROPERTY, "");
  if (spreadsheetId) {
    return SpreadsheetApp.openById(spreadsheetId);
  }
  const spreadsheet = SpreadsheetApp.create(SPREADSHEET_NAME);
  PropertiesService.getScriptProperties().setProperty(
    GENERATED_SPREADSHEET_ID_PROPERTY,
    spreadsheet.getId()
  );
  return spreadsheet;
}

function getSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function ensureHeader_(sheet, header) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(header);
    sheet.setFrozenRows(1);
    return;
  }
  const existing = sheet.getRange(1, 1, 1, header.length).getValues()[0];
  const differs = header.some((value, index) => existing[index] !== value);
  if (differs) {
    sheet.insertRowBefore(1);
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
    sheet.setFrozenRows(1);
  }
}

function getScriptProperty_(key, fallback) {
  return PropertiesService.getScriptProperties().getProperty(key) || fallback;
}

function json_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
