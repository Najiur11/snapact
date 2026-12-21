<p align="center">
  <img src="docs/images/banner.png" alt="SnapAct: snap a photo, make it happen" width="100%" />
</p>

<p align="center">
  <a href="../../releases/latest"><img alt="Download APK" src="https://img.shields.io/badge/Download-APK-E8590C?style=for-the-badge&logo=android&logoColor=white" /></a>
  <img alt="Android" src="https://img.shields.io/badge/Android-only-3DDC84?style=for-the-badge&logo=android&logoColor=white" />
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img alt="Gemini" src="https://img.shields.io/badge/AI-Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" />
</p>

<p align="center">
  <b>SnapAct turns a photo into an action.</b><br/>
  Point the camera at an event poster and it goes into your calendar. A business card becomes a contact,<br/>
  an address opens in Maps, a QR code opens safely, a receipt becomes a list of items and a total.<br/>
  It reads <b>English, বাংলা and العربية</b>.
</p>

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/showcase.png" alt="SnapAct screens" width="100%" />
  <br/><sub>Sample scans: the Bangla and Arabic results are real answers from the AI server.</sub>
</p>

| Home | Camera | Event result |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home.png" width="230" alt="Home screen" /> | <img src="docs/screenshots/camera.png" width="230" alt="Camera screen" /> | <img src="docs/screenshots/event.png" width="230" alt="Event result with Add to Calendar" /> |
| **Contact result** | **History** | **Dark mode** |
| <img src="docs/screenshots/contact.png" width="230" alt="Contact result with Save Contact" /> | <img src="docs/screenshots/history.png" width="230" alt="History with filters" /> | <img src="docs/screenshots/dark.png" width="230" alt="Dark mode" /> |

## What it does

| You photograph | SnapAct gives you |
|---|---|
| 📅 An event poster or invitation | **Add to Calendar** with title, date, time and place filled in, plus Directions |
| 👤 A business card | **Save Contact** with name, company, phones, emails, website; Call and Email in one tap |
| 📍 An address or a shop sign | **Open in Maps** |
| 🔗 A QR code or a printed link | **Open Link**, after a safety check (lookalike domains, raw IPs, `http`, shorteners) |
| 🧾 A receipt | Merchant, date, items and total, ready to copy |
| 📝 Any text | Clean text and a short summary |

### Features

- **Review before acting.** Every field is editable, and fields the AI is unsure about are highlighted.
- **Save directly, with Undo.** With permission, events and contacts are written straight to the phone and can be undone. Without it, Android's own pre-filled form opens instead.
- **Ranked suggestions** for each type, and a **copy button on every field**.
- **Share to SnapAct.** Share a photo from Gallery, WhatsApp or Chrome straight into the app.
- **Duplicate detection.** A perceptual image hash plus matching details (same event, phone, email, link, address or receipt) warns you when you scan something twice.
- **Offline queue.** Scans taken without internet are saved and analysed automatically when the connection returns, with smart retry.
- **History and favorites** on the device, with search, type filters and date filters.
- **Light, Dark and System themes**, a launch animation that can be turned off, and onboarding.

## How it works

```mermaid
flowchart LR
  A[Camera / Gallery / Share] --> B[Resize to 1280px JPEG]
  B --> C[(SQLite + photo on device)]
  C --> D{Online?}
  D -- no --> Q[Offline queue<br/>smart retry] --> D
  D -- yes --> E[Vercel function<br/>/api/analyze]
  E --> F[Gemini Flash-Lite<br/>structured JSON]
  F --> E --> G[zod-validated result<br/>+ image fingerprint]
  G --> H[Review & edit] --> I[Calendar · Contacts · Maps · Link · Share]
```

## Engineering highlights

- **The API key never ships in the app.** The APK only knows the address of a small Vercel function. The function holds the Gemini key, checks input size and type, limits requests per device, and validates the AI's answer with zod. If the model breaks the schema, the app gets a safe fallback instead of a crash.
- **Structured output, not text parsing.** One zod schema is converted to JSON Schema and passed to Gemini, so every answer has the same shape.
- **Offline first.** Every scan is written to SQLite before any network call. A queue retries with backoff (immediately for network, honouring `Retry-After` when the AI is busy, exponential for other errors) and runs on app start, on reconnect, on foreground and every minute.
- **Duplicate detection without storing photos on a server.** The server computes a 64-bit dHash of each photo and returns it. The app compares hashes by Hamming distance and also matches normalised details (phone numbers compared on their last 9 digits, Bangla and Arabic digits converted to 0-9).
- **Bangla and Arabic tested** against the live server with rendered cards. Dates, times, names and places come back correctly; the prompt now forces phone numbers into 0-9 digits after a test showed they came back in Bangla digits.
- **Permissions asked only when needed**, each with its own explanation screen first. No microphone permission at all.
- **Tests and CI.** Jest tests for link safety, event times, field mapping, retry timing, date filters, duplicate keys and digit conversion; Node tests for the server; GitHub Actions runs lint, typecheck and both test suites on every push.

## Tech stack

| Part | Tools |
|---|---|
| App | React Native 0.88, Expo SDK 58, TypeScript, Expo Router, React Compiler |
| Device | expo-camera, expo-image-picker, expo-image-manipulator, expo-sqlite, expo-file-system, expo-calendar, expo-contacts, expo-share-intent, NetInfo |
| Server | Vercel Functions, Google Gen AI SDK, zod, sharp |
| Quality | Jest, node:test, ESLint, GitHub Actions, EAS Build |

## Privacy, honestly

- Photos are sent to **Google Gemini** to be read. On Gemini's free tier, Google may use submitted content to improve its products. Don't scan sensitive documents.
- The SnapAct server keeps nothing: no photos, no results.
- History and photos stay on your phone. **Settings → Privacy → Delete All Data** removes them.
- Photos are not analysed offline. Offline scans wait in a queue until you are back online.
- Calendar and Contacts access is optional and used only to add what you confirm, and to undo it. SnapAct never reads your other events or contacts.

## Try it

**On your phone:** download the APK from [Releases](../../releases/latest) and install it (allow "Install unknown apps" when Android asks).

**From the code:**

```bash
npm install
cp .env.example .env        # set EXPO_PUBLIC_API_URL to your server address
npx expo start              # scan the QR code with Expo Go
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, and `cd server && npm test`.
"Share to SnapAct" needs the APK; it does not work inside Expo Go.

<details>
<summary><b>Deploy your own AI server (free)</b></summary>

1. Get a Gemini API key from Google AI Studio.
2. Import this repo in Vercel and set **Root Directory** to `server`.
3. Add environment variables `GEMINI_API_KEY`, `GEMINI_MODEL` (for example `gemini-3.5-flash-lite`) and, optionally, `APP_TOKEN`.
4. Deploy, then open `https://<your-project>.vercel.app/api/analyze`. It should show `"configured": true`.

</details>

<details>
<summary><b>Build the APK</b></summary>

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Set your server address in `eas.json` (`EXPO_PUBLIC_API_URL`) first. The APK link appears in the terminal and on expo.dev.

</details>

<details>
<summary><b>Update the screenshots</b></summary>

Put phone screenshots named `home`, `camera`, `event`, `contact`, `history` and `dark` in `docs/screenshots/raw/`, then run `npm run showcase`. It frames each one and builds `docs/screenshots/showcase.png`.

</details>

## Project structure

```
src/app/            screens (Expo Router)
src/components/     shared UI: buttons, intro animation, permission explainer
src/features/       capture, analyze, actions, queue, duplicates, share, history
src/db/             SQLite scan store with migrations
src/theme/          design tokens, theme provider
server/             Vercel function: schema, prompt, rate limit, image hash, tests
scripts/            screenshot showcase builder
docs/PLAN.md        roadmap and decisions
```

## Roadmap

- **v1.1:** scan several photos at once, home-screen widget.
- **v2:** smart reminders, receipt expense summary, export history.

## Author

**Md Najiur Rahman Pramanick Rana** · [LinkedIn](https://www.linkedin.com/in/md-najiur-rahman-pramanick-rana-50a0393a4/) · [GitHub](https://github.com/Najiur11)

Released under the [MIT License](LICENSE).
