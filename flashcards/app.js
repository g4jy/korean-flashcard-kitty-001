const data = window.VOCAB_REVIEW_DATA;
const storageKey = "simple-korean-flashcards-progress-v3";
const deviceKey = "simple-korean-flashcards-device-v1";
const appVersion = "2026-07-09.1";

const state = {
  tab: "study",
  studyIndex: 0,
  knownIndex: 0,
  unknownIndex: 0,
  revealed: false,
  progress: {},
};

function initialProgress() {
  return Object.fromEntries(data.cards.map((card) => [card.id, card.defaultStatus || "unchecked"]));
}

function loadProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "{}");
    const migrated = { ...stored };
    for (const [oldId, newId] of Object.entries(data.progressAliases || {})) {
      if (migrated[oldId] && !migrated[newId]) migrated[newId] = migrated[oldId];
      if (migrated[oldId]) delete migrated[oldId];
    }
    state.progress = { ...initialProgress(), ...migrated };
    if (JSON.stringify(stored) !== JSON.stringify(migrated)) saveProgress();
  } catch {
    state.progress = initialProgress();
  }
}

function saveProgress() {
  localStorage.setItem(storageKey, JSON.stringify(state.progress));
}

function getDeviceId() {
  let deviceId = localStorage.getItem(deviceKey);
  if (!deviceId) {
    deviceId = `device-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(deviceKey, deviceId);
  }
  return deviceId;
}

function setExportStatus(message) {
  document.getElementById("exportStatus").textContent = message;
}

function configureExportButton() {
  const exportButton = document.getElementById("export");
  const hasEndpoint = Boolean(window.FLASHCARD_EXPORT_ENDPOINT);
  exportButton.textContent = hasEndpoint ? "submit" : "download";
  exportButton.setAttribute(
    "aria-label",
    hasEndpoint ? "Submit progress to teacher" : "Download progress CSV file"
  );
}

function statusCount(status) {
  return data.cards.filter((card) => state.progress[card.id] === status).length;
}

function uncheckedCards() {
  return data.cards.filter((card) => state.progress[card.id] === "unchecked");
}

function knownCards() {
  return data.cards.filter((card) => state.progress[card.id] === "known");
}

function unknownCards() {
  return data.cards.filter((card) => state.progress[card.id] === "unknown");
}

function currentDeck() {
  if (state.tab === "known") return knownCards();
  if (state.tab === "unknown") return unknownCards();
  return uncheckedCards();
}

function currentIndex() {
  if (state.tab === "known") return state.knownIndex;
  if (state.tab === "unknown") return state.unknownIndex;
  return state.studyIndex;
}

function setCurrentIndex(value) {
  if (state.tab === "known") state.knownIndex = value;
  else if (state.tab === "unknown") state.unknownIndex = value;
  else state.studyIndex = value;
}

function currentCard() {
  const deck = currentDeck();
  if (!deck.length) return null;
  return deck[Math.min(currentIndex(), deck.length - 1)];
}

function switchTab(tab) {
  state.tab = tab;
  state.revealed = false;
  render();
}

function flipCard() {
  if (!currentCard()) return;
  state.revealed = !state.revealed;
  render();
}

function mark(status) {
  const card = currentCard();
  if (!card) return;
  const oldIndex = currentIndex();
  state.progress[card.id] = status;
  saveProgress();
  const deck = currentDeck();
  const shouldAdvanceWithinSameDeck =
    (state.tab === "known" && status === "known") ||
    (state.tab === "unknown" && status === "unknown");
  const nextIndex = shouldAdvanceWithinSameDeck ? oldIndex + 1 : oldIndex;
  setCurrentIndex(Math.min(nextIndex, Math.max(deck.length - 1, 0)));
  state.revealed = false;
  render();
}

function cardFace(card) {
  if (state.tab === "study") {
    return {
      front: card.term,
      back: card.meaning,
      hiddenHint: "tap to see meaning",
      shownHint: card.exampleKo,
    };
  }
  if (state.tab === "unknown") {
    return {
      front: card.term,
      back: card.meaning,
      hiddenHint: "tap to review meaning",
      shownHint: card.exampleKo,
    };
  }
  return {
    front: card.meaning,
    back: card.term,
    hiddenHint: "tap to see Korean",
    shownHint: card.exampleKo,
  };
}

function renderCounter() {
  const unchecked = statusCount("unchecked");
  const known = statusCount("known");
  const unknown = statusCount("unknown");
  const deck = currentDeck();
  const position = deck.length ? Math.min(currentIndex() + 1, deck.length) : 0;
  document.getElementById("counter").textContent =
    `${position}/${deck.length} | known ${known} | unknown ${unknown} | left ${unchecked}`;
}

function renderTabs() {
  const unchecked = statusCount("unchecked");
  const known = statusCount("known");
  const unknown = statusCount("unknown");
  const studyTab = document.getElementById("studyTab");
  const knownTab = document.getElementById("knownTab");
  const unknownTab = document.getElementById("unknownTab");

  studyTab.textContent = `New Words (${unchecked})`;
  knownTab.textContent = `Known Words (${known})`;
  unknownTab.textContent = `Unknown Words (${unknown})`;

  studyTab.setAttribute("aria-pressed", state.tab === "study" ? "true" : "false");
  knownTab.setAttribute("aria-pressed", state.tab === "known" ? "true" : "false");
  unknownTab.setAttribute("aria-pressed", state.tab === "unknown" ? "true" : "false");
}

function renderCard() {
  const card = currentCard();
  const cardEl = document.getElementById("card");
  const actions = document.querySelector(".actions");
  if (!card) {
    actions.hidden = true;
    if (state.tab === "study") {
      cardEl.innerHTML = '<div class="empty">All new words have been checked.<br>Review unknown words or export when you are done.</div>';
    } else if (state.tab === "unknown") {
      cardEl.innerHTML = '<div class="empty">No unknown words now.<br>Words marked as unknown will appear here.</div>';
    } else {
      cardEl.innerHTML = '<div class="empty">No known words yet.<br>Mark words as known in the first tab.</div>';
    }
    return;
  }
  actions.hidden = false;
  const face = cardFace(card);
  cardEl.innerHTML = `
    <div>
      <div class="front">${escapeHtml(face.front)}</div>
      ${state.revealed ? `<div class="back">${escapeHtml(face.back)}</div>` : ""}
      <div class="hint">${escapeHtml(state.revealed ? face.shownHint : face.hiddenHint)}</div>
    </div>
  `;
}

function render() {
  const deck = currentDeck();
  if (currentIndex() >= deck.length) setCurrentIndex(Math.max(deck.length - 1, 0));
  renderTabs();
  renderCounter();
  renderCard();
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function progressRows() {
  return data.cards.map((card, index) => ({
    no: index + 1,
    card_id: card.id,
    status: state.progress[card.id] || "unchecked",
    korean: card.term,
    raw_term: card.rawTerm,
    english: card.meaning,
    part_of_speech: card.partOfSpeech,
    chapter: card.chapter,
    example_ko: card.exampleKo,
    example_en: card.exampleEn,
    source: card.source,
    central_vocab_id: card.centralVocabId,
    central_topik_level: card.centralTopikLevel,
    fly_level: card.flyLevel,
  }));
}

function buildCsv() {
  const header = [
    "No",
    "Card ID",
    "Status",
    "Korean",
    "Raw term",
    "English",
    "Part of speech",
    "Chapter",
    "Korean example",
    "English example",
    "Source",
    "Central vocab ID",
    "Central TOPIK level",
    "Fly level",
  ];
  const rows = progressRows().map((row) => [
    row.no,
    row.card_id,
    row.status,
    row.korean,
    row.raw_term,
    row.english,
    row.part_of_speech,
    row.chapter,
    row.example_ko,
    row.example_en,
    row.source,
    row.central_vocab_id,
    row.central_topik_level,
    row.fly_level,
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

function downloadCsv(message = "Progress file downloaded. Please send the CSV file to your teacher.") {
  const csv = buildCsv();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `korean_vocab_progress_${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setExportStatus(message);
}

function buildExportPayload() {
  const exportedAt = new Date().toISOString();
  const summary = {
    known: statusCount("known"),
    unknown: statusCount("unknown"),
    unchecked: statusCount("unchecked"),
    total: data.cards.length,
  };
  return {
    schemaVersion: "flashcard-export.v2",
    submissionId: `${window.FLASHCARD_STUDENT_KEY || "student"}-${Date.now().toString(36)}`,
    appId: window.FLASHCARD_APP_ID || "korean-flashcards",
    appVersion,
    studentKey: window.FLASHCARD_STUDENT_KEY || "student",
    exportedAt,
    deckTitle: data.title,
    pageUrl: window.location.href,
    userAgent: navigator.userAgent,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    deviceId: getDeviceId(),
    summary,
    rows: progressRows(),
  };
}

async function exportProgress() {
  const endpoint = window.FLASHCARD_EXPORT_ENDPOINT;
  const payload = buildExportPayload();
  if (endpoint) {
    try {
      setExportStatus("Submitting progress...");
      await fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
      });
      setExportStatus("Progress submitted. Thank you!");
      return;
    } catch {
      downloadCsv("Progress could not be submitted, so a CSV file was downloaded. Please send it to your teacher.");
      return;
    }
  }
  downloadCsv();
}

document.getElementById("studyTab").addEventListener("click", () => switchTab("study"));
document.getElementById("knownTab").addEventListener("click", () => switchTab("known"));
document.getElementById("unknownTab").addEventListener("click", () => switchTab("unknown"));
document.getElementById("card").addEventListener("click", flipCard);
document.getElementById("card").addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    flipCard();
  }
});
document.getElementById("know").addEventListener("click", () => mark("known"));
document.getElementById("unknown").addEventListener("click", () => mark("unknown"));
document.getElementById("export").addEventListener("click", exportProgress);

configureExportButton();
loadProgress();
render();
