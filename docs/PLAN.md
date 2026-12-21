# SnapAct: কাজের পরিকল্পনা

এই ফাইলে প্রথম brief-এর ৭টা প্রশ্নের উত্তর আছে। কোড বা টুলের নাম ইংরেজিতে রাখা হয়েছে।
এটা জীবন্ত ডকুমেন্ট: প্রতিটা phase শেষে "অবস্থা" অংশটা আপডেট করবেন।

**অবস্থা (২০ ডিসেম্বর ২০২৬):** v1-এর সব ফিচার কোডে শেষ, ৮, ৯, ১৩ সহ: Share to SnapAct (APK-তে চলে, Expo Go-তে নয়), ক্রম অনুযায়ী action suggestion, আলাদা field copy, Calendar/Contacts-এ সরাসরি সেভ ও Undo, নিশ্চিত success বার্তা, তারিখ ফিল্টার, duplicate detection (ছবির perceptual hash + তথ্যের মিল)। বাংলা ও আরবি ছবি আসল server-এ পরীক্ষা হয়েছে: তারিখ, সময়, নাম, জায়গা ঠিক পড়ে; ফোন নম্বর এখন 0-9 অঙ্কে আসবে (নতুন prompt deploy হওয়ার পর)। Server deploy হয়ে গেছে (`snapact-server.vercel.app`)। বাকি শুধু ইউজারের হাতের কাজ: `eas.json`-এ server-এর ঠিকানা বসানো, EAS দিয়ে APK বানানো, README-তে demo GIF ও স্ক্রিনশট।

**সিদ্ধান্ত (১৬ ডিসেম্বর):** SnapAct শুধু **Android অ্যাপ**। ওয়েবসাইট বাদ। পোর্টফোলিওর জন্য README-তে demo GIF, স্ক্রিনশট আর GitHub Releases-এ APK থাকবে (Phase 8)।

---

## ১. আইডিয়া রিভিউ

**শক্ত দিক**
- একটা পরিষ্কার সমস্যা: ছবির তথ্য হাতে টাইপ করা। recruiter এক লাইনেই বুঝবেন অ্যাপটা কী করে।
- পুরো মোবাইল স্ট্যাক দেখানো যায়: camera, permission, native intent (calendar/contacts), লোকাল ডাটাবেস, offline, AI আর একটা নিরাপদ backend।
- "Review before action" ভালো সিদ্ধান্ত। AI ভুল করলেও ইউজার নিয়ন্ত্রণে থাকে।

**দুর্বল দিক**
- ২০টা v1 ফিচার একজন নতুন মোবাইল ডেভেলপারের জন্য অনেক। বাকি থেকে গেলে অর্ধেক-শেষ পোর্টফোলিও খারাপ দেখায়। তাই নিচের phase-এ ভাগ করা হলো।
- AI-এর গুণমান বাস্তব ছবির ওপর নির্ভর করে (ঝাপসা, বাংলা হাতের লেখা)। ডেমোর জন্য ভালো স্যাম্পল ছবি রাখুন।
- Free tier-এর সীমা আর মডেল বদলে যায় (Gemini 2.5 মডেল অক্টোবর ২০২৬-এ বন্ধ হয়েছে)। তাই মডেলের নাম কোডে নয়, env variable-এ রাখা হবে।

**recruiter-এর চোখে আলাদা করতে**
- README-তে ৩০ সেকেন্ডের demo GIF আর "Install APK" বোতাম, সাথে architecture diagram।
- বাংলা আর আরবি ছবি থেকে তথ্য বের করার ডেমো। এটা খুব কম অ্যাপে দেখা যায়।
- কিছু unit test (JSON parsing, link safety, queue retry) আর GitHub Actions-এ lint ও typecheck।
- একটা ছোট "Privacy" পেজ, যেখানে সৎভাবে বলা থাকবে কোন ডাটা কোথায় যায়।

**নতুন ফিচারের আইডিয়া** (v1-এর পরে): Bangla/English UI ভাষা বদল, ছবি না রেখে শুধু ডাটা রাখার অপশন, receipt থেকে "split bill" হিসাব।

---

## ২. প্রযুক্তিগত ঝুঁকি ও সমাধান

| ঝুঁকি | কেন সমস্যা | সমাধান |
|---|---|---|
| Expo Go সীমা | Expo Go-তে শুধু বিল্ট-ইন native module থাকে। Share intent-এর মতো native config Expo Go-তে চলে না। | Phase 1–6 Expo Go-তে চলবে। Phase 7-এ "development build" (`eas build --profile development`) বানিয়ে ফোনে ইনস্টল করবেন। |
| "Share to SnapAct" | অন্য অ্যাপ থেকে ছবি নিতে Android intent filter লাগে, যা config plugin দিয়ে যোগ হয়। | কমিউনিটি লাইব্রেরি (যেমন `expo-share-intent`) ব্যবহার, SDK 58-এর সাথে compatible কি না যাচাই করে। না মিললে এটা v1.1-এ সরবে। |
| Permission | Android 13+ এ ছবির জন্য আলাদা permission, আর calendar ও contacts প্রতিবার আলাদাভাবে চাইতে হয়। ইউজার "Don't ask again" দিলে আর পপআপ আসে না। | প্রতিটা permission চাওয়ার আগে নিজস্ব ব্যাখ্যার স্ক্রিন। প্রত্যাখ্যাত হলে "Open Settings" বোতাম। |
| Free tier-এর সীমা | প্রতি মিনিট আর প্রতি দিনের request সীমিত। সীমা প্রতি project-এ, key-তে নয়। | Proxy-তে প্রতি ডিভাইস rate limit, 429 এলে backoff সহ retry, আর ইউজারকে পরিষ্কার মেসেজ। |
| Free tier-এ ডাটা ব্যবহার | Free tier-এ Google পাঠানো ডাটা তাদের product উন্নত করতে ব্যবহার করতে পারে, এবং মানুষ রিভিউয়ারও পড়তে পারে। | Privacy স্ক্রিন আর README-তে সৎভাবে লেখা: "Photos are sent to Google Gemini to be read. On the free tier Google may use them to improve its products." সংবেদনশীল ডকুমেন্ট (আইডি কার্ড ইত্যাদি) স্ক্যান না করার পরামর্শ। |
| ছবির সাইজ ও গতি | ফোনের ছবি ৩–১২ MB। আপলোড ধীর হয় আর Vercel-এর request body সীমা ছাড়িয়ে যায়। | `expo-image-manipulator` দিয়ে লম্বা দিক ~1280px, JPEG ~0.7 করা (প্রায় ২০০–৪০০ KB)। |
| API key ফাঁস | APK decompile করলে ভেতরের key বের করা যায়। | Key শুধু Vercel env variable-এ থাকবে। অ্যাপ শুধু নিজের proxy URL জানে। |
| Proxy অপব্যবহার | কেউ proxy URL দিয়ে আপনার কোটা শেষ করে দিতে পারে। | প্রতি ডিভাইস ID rate limit (Upstash Redis free tier), payload সাইজ সীমা, আর শুধু JSON image input গ্রহণ। |
| AI ভুল JSON দেয় | মডেল মাঝে মাঝে schema ভাঙে। | Structured output (JSON schema) চালু, server-এ zod দিয়ে যাচাই, ব্যর্থ হলে `type: "other"`। |
| Offline queue | অ্যাপ বন্ধ থাকলে ব্যাকগ্রাউন্ডে কাজ নিশ্চিত নয়। | অ্যাপ খোলা অবস্থায় আর NetInfo "online" হলে queue চালানো। "Works offline" কখনো দাবি করা হবে না। |

---

## ৩. AI-এর JSON schema আর Gemini prompt

### ৩.১ সব টাইপের জন্য একই খোলস

```ts
type ScanType = 'event' | 'contact' | 'place' | 'text' | 'receipt' | 'link' | 'product' | 'other';

type AnalyzeResult = {
  type: ScanType;
  confidence: number;            // 0..1, পুরো ফলাফলের ওপর
  language: string;              // প্রধান ভাষা, BCP-47: "en", "bn", "ar"
  title: string;                 // তালিকায় দেখানোর ছোট নাম
  summary: string;               // এক লাইনের সারাংশ
  fields: EventFields | ContactFields | PlaceFields | TextFields
        | ReceiptFields | LinkFields | ProductFields | Record<string, never>;
  lowConfidenceFields: string[]; // যে ফিল্ডগুলো ইউজারকে মিলিয়ে দেখতে বলা হবে
  rawText: string;               // ছবিতে পড়া পুরো লেখা (কপি আর সার্চের জন্য)
};
```

### ৩.২ প্রতি টাইপের ফিল্ড

```ts
type EventFields = {
  title: string;
  startDate: string | null;   // "YYYY-MM-DD"
  startTime: string | null;   // "HH:mm" (24h)
  endDate: string | null;
  endTime: string | null;
  location: string | null;
  organizer: string | null;
  description: string | null;
};

type ContactFields = {
  fullName: string | null;
  jobTitle: string | null;
  company: string | null;
  phones: string[];           // যেমন লেখা আছে
  emails: string[];
  website: string | null;
  address: string | null;
};

type PlaceFields = { name: string | null; address: string; city: string | null; country: string | null };

type TextFields = { cleanText: string; bulletSummary: string[] };

type ReceiptFields = {
  merchant: string | null;
  date: string | null;        // "YYYY-MM-DD"
  currency: string | null;    // ISO 4217, যেমন "BDT"
  total: number | null;
  tax: number | null;
  items: { name: string; quantity: number | null; price: number | null }[];
};

type LinkFields = { url: string; source: 'qr' | 'printed' };

type ProductFields = { name: string | null; brand: string | null; details: string[] };
```

এই TypeScript টাইপ থেকে Phase 3-এ JSON Schema বানিয়ে Gemini-র structured output-এ পাঠানো হবে। একই schema server-এ zod দিয়ে আবার যাচাই হবে।

### ৩.৩ Prompt (system instruction)

```
You read one photo and extract information a user can act on.

Rules:
- Pick exactly one type: event, contact, place, text, receipt, link, product, other.
- Return only JSON that matches the given schema. No markdown.
- Copy names, phone numbers, emails and addresses exactly as written. Do not translate them.
- Text may be in English, Bangla or Arabic, or a mix. Set "language" to the main language.
- Dates: output YYYY-MM-DD. If the year is missing, use the next upcoming date and add "startDate" to lowConfidenceFields.
- Never invent data. If a value is not visible, use null (or an empty list).
- Put every field you are unsure about in lowConfidenceFields.
- confidence is your overall certainty from 0 to 1.
- If a QR code is visible and readable, type is "link" unless the photo is clearly something else.
- If the image is unreadable or has no useful information, use type "other" and confidence below 0.3.
Today's date is {{TODAY}} and the user's time zone is {{TIMEZONE}}.
```

`{{TODAY}}` আর `{{TIMEZONE}}` অ্যাপ পাঠাবে, যাতে "next Friday"-এর মতো লেখা ঠিক তারিখে বদলানো যায়।

---

## ৪. Folder structure

একটা GitHub repo, দুই অংশ: মূল ফোল্ডারে Expo অ্যাপ, আর `server/` ফোল্ডারে Vercel proxy। Vercel-এ project বানানোর সময় **Root Directory = `server`** দেবেন।

```
snapact/
├─ app.json                  Expo config (নাম, আইকন, splash, permission)
├─ assets/images/            আইকন, splash, লোগো
├─ docs/PLAN.md              এই ফাইল
├─ src/
│  ├─ app/                   শুধু স্ক্রিন আর layout (Expo Router)
│  │  ├─ _layout.tsx         ফন্ট, থিম, Stack
│  │  ├─ index.tsx           intro (চালু থাকলে) → প্রথমবার onboarding, পরে home
│  │  └─ (app)/              অ্যাপের সব স্ক্রিন
│  │     ├─ (tabs)/          home, history, favorites, settings
│  │     ├─ onboarding.tsx
│  │     ├─ camera.tsx       আসল ক্যামেরা, flash, গ্যালারি, permission ব্যাখ্যা
│  │     ├─ preview.tsx      ছবি দেখে Retake / Use Photo
│  │     ├─ processing.tsx   (আসল AI Phase 4)
│  │     ├─ result.tsx       (আসল ফলাফল Phase 4; পরে result/[id].tsx)
│  │     └─ privacy.tsx
│  ├─ data/demo.ts           sample data (আসল ডাটা এলে মুছে যাবে)
│  ├─ components/            শেয়ার করা UI (AppText, GradientButton, ...)
│  ├─ features/
│  │  ├─ capture/            ক্যামেরা, গ্যালারি, ছবি ছোট করা
│  │  ├─ analyze/            proxy কল, schema, retry
│  │  ├─ actions/            calendar, contacts, maps, clipboard, share
│  │  ├─ history/            SQLite কুয়েরি, সার্চ, favorites
│  │  └─ queue/              offline queue, NetInfo
│  ├─ db/                    SQLite migration ও টেবিল
│  ├─ lib/                   ছোট utility (date, url safety, device id)
│  └─ theme/                 tokens.ts, ThemeProvider.tsx
├─ server/                   Vercel proxy (আলাদা package.json)
│  ├─ api/analyze.ts         POST: ছবি নেয়, Gemini ডাকে, JSON ফেরত দেয়
│  ├─ lib/schema.ts          zod schema (অ্যাপের টাইপের সাথে মিল রেখে)
│  ├─ lib/rateLimit.ts       প্রতি ডিভাইস সীমা
│  └─ .env.example           GEMINI_API_KEY, GEMINI_MODEL, ...
└─ __tests__/                unit test
```

---

## ৫. Phase আর আনুমানিক সময়

সময় হিসাব ধরা হয়েছে দিনে ২–৩ ঘণ্টা কাজ আর প্রথম মোবাইল অ্যাপ হিসেবে। প্রতিটা phase শেষে অ্যাপ ফোনে চলবে।

| Phase | কী হবে | শেষে কী চলবে | সময় |
|---|---|---|---|
| **1** ✅ | প্রজেক্ট, থিম সিস্টেম, সব স্ক্রিনের UI (sample data), intro + onboarding | Expo Go-তে পুরো অ্যাপ ঘুরে দেখা যায় | ১–২ দিন |
| **2** ✅ | আসল ক্যামেরা (নিজস্ব স্ক্রিন), গ্যালারি, Android crop, ছবি ছোট করা, permission-এর আগে ব্যাখ্যা | ছবি তুলে বা বেছে preview দেখা যায় | ৩–৫ দিন |
| **3** ✅ | Vercel proxy, Gemini structured output, zod যাচাই, rate limit | অ্যাপ থেকে ছবি পাঠালে JSON ফেরত আসে | ৩–৪ দিন |
| **4** ✅ | Processing স্ক্রিন, Result/Review ফর্ম, অ্যাকশন (Calendar, Contacts, Maps, Copy, Share), success/failure toast, confidence warning | পুরো "ছবি → অ্যাকশন" কাজ করে | ৫–৭ দিন |
| **5** ✅ | SQLite history, search, filter chip, favorites, scan details, delete, "Delete All Data" | পুরোনো স্ক্যান খোলা যায় | ৩–৪ দিন |
| **6** ✅ | Offline queue (pending, processing, completed, failed), smart retry | নেট ছাড়া স্ক্যান পরে নিজে বিশ্লেষণ হয় | ৩–৪ দিন |
| **7** ✅ | Onboarding (৩ ধাপ), Privacy স্ক্রিন, Share to SnapAct (development build), link safety | অন্য অ্যাপ থেকে share করা যায় | ৩–৫ দিন |
| **8** ✅ | Test, README, screenshot, demo GIF, EAS Build দিয়ে APK, GitHub Releases | Recruiter GIF দেখে বা APK ইনস্টল করে দেখতে পারেন | ৩–৪ দিন |

মোট মোটামুটি **৫–৭ সপ্তাহ**।

**হালনাগাদ (২০ ডিসেম্বর):** ৮, ৯, ১১, ১৩-ও v1-এ শেষ, তাই v1-এ এখন ফিচার ১–২০ সবই আছে।

এই phase-গুলোতে প্রথমে ছিল ফিচার ১–৭, ১০, ১২, ১৪–২০। এর মধ্যে ১০ (confidence warning), ১২ (smart retry) আর ১৬ (link safety) আগের প্রস্তাবে v1.1-এ ছিল। কিন্তু এগুলো ছোট কাজ আর সংশ্লিষ্ট phase-এর সাথে স্বাভাবিকভাবে মিলে যায়, তাই v1.0-এ রাখা হয়েছে। ১১ (বাংলা/আরবি) prompt-এ আগে থেকেই আছে, শুধু বাস্তব ছবিতে টেস্ট বাকি। ৮, ৯, ১৩ v1.1-এ যাবে, আর ২১–২৭ v2-তে।

---

## ৬. স্ক্রিন আর প্রধান component

| স্ক্রিন | প্রধান component |
|---|---|
| Splash | Native splash (app.json), লোগো |
| Onboarding | ৩টা পেজ, dots indicator, Next/Skip, permission ব্যাখ্যার কার্ড |
| Home | শুভেচ্ছা, `GradientButton` "Scan Now", Quick Actions, Recent Scans তালিকা |
| Camera | `CameraView`, স্ক্যান ফ্রেম, শাটার, গ্যালারি বোতাম, flash টগল |
| Processing | লোডিং রিং, অবস্থা লেখা, Cancel |
| Result / Review | টাইপ ব্যাজ + confidence, এডিটযোগ্য ফিল্ড (কম নিশ্চিত ফিল্ড হাইলাইট), প্রধান অ্যাকশন বোতাম, Share/Edit/Copy, Undo |
| Scan History | সার্চ বক্স, filter chip, স্ক্যানের সারি (আইকন, শিরোনাম, তারিখ, তারা) |
| Favorites | একই সারি, শুধু favorites |
| Scan Details | Review ফর্মের read-only রূপ + অ্যাকশন |
| Settings | অ্যাপ কার্ড, Theme (Light/Dark/System), Privacy, Clear History, About |
| Privacy | সৎ বিবৃতি, "Delete All Data" (গাঢ় লাল, আলাদা আইকন, confirm dialog) |

শেয়ার করা component: `AppText`, `Screen`, `GradientButton`, `EmptyState`, `SegmentedControl`, `BrandMark`; পরে `Toast`, `ScanRow`, `FieldInput`, `ConfirmDialog`।

---

## ৭. প্রস্তুতির চেকলিস্ট

- [ ] Node.js LTS, Git, VS Code
- [ ] VS Code extension: ESLint, Prettier (ঐচ্ছিক)
- [ ] Android ফোনে **Expo Go** (Play Store), পিসি আর ফোন একই Wi-Fi-তে
- [ ] Expo account (expo.dev): APK বানাতে লাগবে
- [ ] Google AI Studio থেকে Gemini API key। key কোথাও commit করবেন না।
- [ ] Vercel account (GitHub দিয়ে লগইন)
- [ ] Upstash account (rate limit-এর জন্য, free tier), Phase 3-এ
- [ ] ফোনে Developer options আর USB debugging (development build-এর সময় লাগবে)
- [ ] ১০–১৫টা টেস্ট ছবি: পোস্টার, ভিজিটিং কার্ড, রসিদ, QR, বাংলা লেখা

---

## Phase 1 চালানোর নিয়ম

```bash
npm install
npx expo start
```

টার্মিনালে QR কোড আসবে। ফোনের Expo Go দিয়ে স্ক্যান করলে অ্যাপ খুলবে। কোড সেভ করলে ফোনে নিজে আপডেট হবে।

যাচাইয়ের কমান্ড: `npm run lint` আর `npm run typecheck`।

**মনে রাখবেন:** নতুন প্যাকেজ সবসময় `npx expo install <package>` দিয়ে যোগ করবেন, `npm install` দিয়ে নয়। এতে SDK-এর সাথে মেলে এমন ভার্সন বসে।
