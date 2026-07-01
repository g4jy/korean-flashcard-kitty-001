const data = window.VOCAB_REVIEW_DATA;
const storageKey = "simple-korean-flashcards-progress-v3";

const state = {
  tab: "study",
  studyIndex: 0,
  knownIndex: 0,
  revealed: false,
  progress: {},
};

function initialProgress() {
  return Object.fromEntries(data.cards.map((card) => [card.id, "unchecked"]));
}

function loadProgress() {
  try {
    state.progress = { ...initialProgress(), ...JSON.parse(localStorage.getItem(storageKey) || "{}") };
  } catch {
    state.progress = initialProgress();
  }
}

function saveProgress() {
  localStorage.setItem(storageKey, JSON.stringify(state.progress));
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

function currentDeck() {
  return state.tab === "study" ? uncheckedCards() : knownCards();
}

function currentIndex() {
  return state.tab === "study" ? state.studyIndex : state.knownIndex;
}

function setCurrentIndex(value) {
  if (state.tab === "study") state.studyIndex = value;
  else state.knownIndex = value;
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
  const shouldAdvanceWithinSameDeck = state.tab === "known" && status === "known";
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
    `${position}/${deck.length} · known ${known} · unknown ${unknown} · left ${unchecked}`;
}

function renderTabs() {
  document.getElementById("studyTab").setAttribute("aria-pressed", state.tab === "study" ? "true" : "false");
  document.getElementById("knownTab").setAttribute("aria-pressed", state.tab === "known" ? "true" : "false");
}

function renderCard() {
  const card = currentCard();
  const cardEl = document.getElementById("card");
  const actions = document.querySelector(".actions");
  if (!card) {
    actions.hidden = true;
    cardEl.innerHTML = state.tab === "study"
      ? '<div class="empty">All words have been checked.<br>Use export when you are done.</div>'
      : '<div class="empty">No known words yet.<br>Mark words as known in the first tab.</div>';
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
    status: state.progress[card.id] || "unchecked",
    korean: card.term,
    english: card.meaning,
    chapter: card.chapter,
    example_ko: card.exampleKo,
    example_en: card.exampleEn,
  }));
}

function buildCsv() {
  const header = ["No", "Status", "Korean", "English", "Chapter", "Korean example", "English example"];
  const rows = progressRows().map((row) => [
    row.no,
    row.status,
    row.korean,
    row.english,
    row.chapter,
    row.example_ko,
    row.example_en,
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

function downloadCsv() {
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
}

async function exportProgress() {
  const endpoint = window.FLASHCARD_EXPORT_ENDPOINT;
  if (endpoint) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exportedAt: new Date().toISOString(),
          summary: {
            known: statusCount("known"),
            unknown: statusCount("unknown"),
            unchecked: statusCount("unchecked"),
          },
          rows: progressRows(),
        }),
      });
      if (response.ok) return;
    } catch {
      // Fall back to local CSV download.
    }
  }
  downloadCsv();
}

document.getElementById("studyTab").addEventListener("click", () => switchTab("study"));
document.getElementById("knownTab").addEventListener("click", () => switchTab("known"));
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

loadProgress();
render();
