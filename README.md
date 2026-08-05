# Korean Vocabulary Flashcards - Early Chapters

Static flashcard app for Korean vocabulary review.

## Contents

- `flashcards/index.html`: open locally or host with GitHub Pages.
- `flashcards/data/app_data.js`: vocabulary data.
- `flashcards/config.js`: optional Google Apps Script export endpoint.
- `google_apps_script/Code.gs`: optional endpoint that appends exports to Google Sheets and can email a notification.
- `google_apps_script/appsscript.json`: matching Web App manifest.

## Live App

- Repository: https://github.com/g4jy/korean-flashcard-kitty-001
- GitHub Pages: https://g4jy.github.io/korean-flashcard-kitty-001/
- App path: https://g4jy.github.io/korean-flashcard-kitty-001/flashcards/

## Privacy

This public-ready copy does not include personal names. Review before publishing.

## Progress Memory

The app uses browser localStorage keyed by stable card IDs. Progress stays on the same phone/browser unless the student clears site data, uses private mode, changes browser, or resets the device.

2026-07-08 update: 31 teacher-seeded unknown words were appended as new cards with stable IDs. Existing card IDs were not changed, so existing local `known` / `unknown` progress is preserved. New teacher-seeded words default to `unknown` only when there is no existing local value for that card.

2026-07-09 update: the completed 1,500-word central vocabulary diagnostic was read across all 10 tabs. The 666 unchecked words were synced into the app: 46 existing cards now default to `unknown`, and 620 new diagnostic cards were appended with stable IDs. One pre-existing duplicate card was merged through a progress alias. The same localStorage key is still used, so existing browser progress is preserved.

2026-07-09.2 update: progress now tracks both directions. `known` means the student can recall the English meaning from the Korean card. `mastered` means the student also succeeds on the Known Words tab, where the English meaning is shown first and the student recalls the Korean word. Legacy `known` / `unknown` browser progress is migrated automatically without clearing localStorage.

2026-07-22.1 update: newly learner-reported vocabulary, expressions, and grammar were added as review cards. Existing matching card IDs are retained and linked to the new report; new cards receive stable IDs and start in `unknown`. The update keeps the same localStorage key, so prior `known`, `unknown`, and `mastered` progress on the same browser is preserved.

2026-07-29.1 update: all learner-reported items from Reading 7-24 and Writing 7-9 were reviewed card by card. Thirty matching cards keep their existing IDs and receive the new report evidence; 196 contextual vocabulary, expression, and grammar cards are appended with stable IDs. Ambiguous forms such as `포장`, `편`, `밀다`, `들다`, `갖다`, and `붙이다` are separated into useful context phrases. Existing browser progress remains authoritative, and only newly appended cards start in `unknown`.

2026-08-05.1 update: the 71 learner-reported items from Reading 25-30 and Writing 10-12 were reconciled into 65 reviewed meaning units. Twenty-three matching cards keep their IDs and receive the new context, while 42 cards are appended with stable IDs. Cross-group holiday duplicates are merged, `맞이하는` is normalized to `맞이하다`, the unsupported reported form `두리다` is corrected to source-backed `두다`, and ambiguous senses are separated as `전을 부치다` and `얼굴이 당기다`. Existing browser progress remains authoritative, and only newly appended cards start in `unknown`.

The app now has four tabs:

- `New Words`: unchecked words.
- `Known Words`: words known Korean-to-English but not yet mastered English-to-Korean.
- `Unknown Words`: words marked `I don't know this`, including teacher-seeded unknown words.
- `Mastered`: words recalled successfully in both directions, available for later self-checking.

2026-07-29.3 update: every deck can be shuffled without changing saved progress. A fourth `Mastered` tab keeps fully learned words available for a bounded self-check in both directions and shows a clear completion state before another shuffled pass. A successful recap keeps the card mastered. A failed Korean-to-English recap returns the card to `unknown`; a failed English-to-Korean recap returns it to `known`, so the missing direction can be practiced again. Submission messages now show the generated submission ID and accurately distinguish a sent request from teacher-side receipt confirmation.

## Export Automation

If `window.FLASHCARD_EXPORT_ENDPOINT` is set in `flashcards/config.js`, the export button sends progress JSON to that endpoint. If the endpoint is empty or the network request fails, export falls back to a CSV download.

When no endpoint is configured, the app labels the button `download` and tells the student to send the downloaded CSV file to the teacher. When an endpoint is configured, the app labels the button `submit` and posts the full progress payload to the teacher-side endpoint.

Use `google_apps_script/Code.gs` as a Google Apps Script Web App endpoint. The endpoint writes:

- `submissions`: one row per export click.
- `rows`: one row per card status in that export, including `ko_to_en_known`, `en_to_ko_known`, `mastered`, `last_reviewed_at`, and `last_action`.
- `raw_exports`: the full JSON payload for recovery/debugging.

The app sends a simple `no-cors` POST so Google Apps Script can receive the payload from GitHub Pages without a browser CORS failure. Because `no-cors` responses are opaque in the browser, the app can confirm that the request was sent, but final receipt should be checked in the Google Sheet.

## Export Endpoint Setup

1. Create a new Google Apps Script project.
2. Paste `google_apps_script/Code.gs`.
3. Use `google_apps_script/appsscript.json` as the manifest.
4. Optional: set script properties `SPREADSHEET_ID` and `NOTIFY_EMAIL`.
   - If `SPREADSHEET_ID` is blank, the script creates one sheet and stores its ID in `GENERATED_SPREADSHEET_ID`.
5. Deploy as Web App:
   - Execute as: Me
   - Who has access: Anyone with the link
6. Copy the Web App `/exec` URL into `flashcards/config.js`:

```js
window.FLASHCARD_EXPORT_ENDPOINT = "https://script.google.com/macros/s/.../exec";
```

7. Publish the repo update. The student-facing button will change from `download` to `submit`.

