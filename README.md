# SnapAct

**Snap a photo. Make it happen.**

SnapAct is an Android app that turns a photo into an action. Point the camera at an event poster and add it to your calendar; at a business card and save the contact; at an address and open it in Maps; at a receipt and get its items and total; at a QR code and open the link safely.

> Demo GIF and screenshots: _add `docs/demo.gif` and `docs/screens/*.png` here_
> Download: see the latest APK under **Releases**.

## Features

- **Scan anything**: camera with a scan frame and flash, or pick from the gallery with Android's crop screen.
- **AI understanding**: Google Gemini reads the photo and returns structured data (events, contacts, places, receipts, links, text), in English, Bangla or Arabic.
- **Review before acting**: every field is editable; fields the AI is unsure about are highlighted.
- **One-tap actions**: Add to Calendar, Save Contact, Open in Maps, Open Link (with safety checks), Copy, Share.
- **History & favorites**: stored on the phone with SQLite, searchable and filterable.
- **Offline queue**: scans taken offline are saved and analysed automatically when the connection returns, with smart retry.
- **Light, Dark and System themes**, a launch animation (can be turned off), onboarding.

## How it works

```mermaid
flowchart LR
  A[Camera / Gallery] --> B[Resize to 1280px JPEG]
  B --> C[(SQLite + photo on device)]
  C --> D{Online?}
  D -- no --> Q[Offline queue] --> D
  D -- yes --> E[Vercel function /api/analyze]
  E --> F[Gemini Flash, structured JSON output]
  F --> E --> G[Validated result]
  G --> H[Review & edit] --> I[Calendar / Contacts / Maps / Link / Share]
```

- The **Gemini API key never ships in the app**: the app only knows the address of a small Vercel function (`server/`), which holds the key, validates input and output with zod, and rate-limits per device.
- Calendar and Contacts use Android's own "new event / new contact" screens, pre-filled. The user taps Save there, so SnapAct needs **no calendar or contacts permission** and never writes anything silently.

## Tech stack

React Native · Expo SDK 58 · TypeScript · Expo Router · expo-camera · expo-image-picker · expo-image-manipulator · expo-sqlite · expo-file-system · NetInfo · Vercel Functions · Google Gen AI SDK · zod · Jest · GitHub Actions

## Privacy, honestly

- Photos are sent to **Google Gemini** to be read. On Gemini's free tier, Google may use submitted content to improve its products. Avoid scanning sensitive documents.
- Images are not stored on the SnapAct server.
- Scan history and photos stay on your phone. **Settings → Privacy → Delete All Data** removes them.
- The app does not analyse photos offline: offline scans wait in a queue until you are back online.

## Run it locally

Requirements: Node.js LTS, an Android phone with **Expo Go**, same Wi-Fi as your computer.

```bash
npm install
cp .env.example .env        # then set EXPO_PUBLIC_API_URL to your server address
npx expo start
```

Scan the QR code with Expo Go.

Checks: `npm run lint`, `npm run typecheck`, `npm test` (and `cd server && npm test`).

## Deploy the AI server (free)

1. Get a Gemini API key from Google AI Studio.
2. Import this repo in Vercel and set **Root Directory** to `server`.
3. Add environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL` (a current Gemini Flash model id from AI Studio) and, optionally, `APP_TOKEN`.
4. Deploy, then open `https://<your-project>.vercel.app/api/analyze`: it should show `"configured": true`.

## Build the APK

```bash
npm install -g eas-cli
eas login
eas build:configure          # first time only
eas build -p android --profile preview
```

Set your server address in `eas.json` (`EXPO_PUBLIC_API_URL`) first. The finished APK link appears in the terminal and on expo.dev; attach it to a GitHub Release.

## Project structure

```
src/app/            screens (Expo Router)
src/components/     shared UI
src/features/       capture, analyze, actions, queue
src/db/             SQLite scan store
src/theme/          design tokens, theme provider
server/             Vercel function, schema, prompt, rate limit, tests
docs/PLAN.md        roadmap and decisions
```

## Roadmap

- v1.1: "Share to SnapAct" from other apps (needs a development build), multi-photo batch scan, home-screen widget.
- v2: smart reminders, receipt expense summary, export history.
