# Korean Vocabulary Flashcards - Early Chapters

Static flashcard app for Korean vocabulary review.

## Contents

- `flashcards/index.html`: open locally or host with GitHub Pages.
- `flashcards/data/app_data.js`: vocabulary data.
- `flashcards/config.js`: optional Google Apps Script export endpoint.
- `google_apps_script/Code.gs`: optional endpoint that appends exports to Google Sheets and can email a notification.

## Live App

- Repository: https://github.com/g4jy/korean-flashcard-kitty-001
- GitHub Pages: https://g4jy.github.io/korean-flashcard-kitty-001/
- App path: https://g4jy.github.io/korean-flashcard-kitty-001/flashcards/

## Privacy

This public-ready copy does not include personal names. Review before publishing.

## Progress Memory

The app uses browser localStorage. Progress stays on the same phone/browser unless the student clears site data, uses private mode, changes browser, or resets the device.

## Export Automation

If `window.FLASHCARD_EXPORT_ENDPOINT` is set in `flashcards/config.js`, the export button sends progress JSON to that endpoint. If the endpoint is empty or the network request fails, export falls back to a CSV download.

Use `google_apps_script/Code.gs` as a Google Apps Script Web App endpoint to append exports to a Google Sheet and optionally send an email notification. The app sends a simple `no-cors` POST so Google Apps Script can receive the payload from GitHub Pages without a browser CORS failure.

