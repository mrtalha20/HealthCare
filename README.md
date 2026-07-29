# Health Dashboard

Accessible, voice-first health tracker for non-tech-savvy patients,
with caregiver monitoring, offline support, and multi-language UI.

---

## Quick start

```bash
npm install
cp .env.example .env
# Edit .env — set NEXTAUTH_SECRET to: openssl rand -base64 32

npx prisma migrate dev --name init
npx prisma db seed         
 # creates margaret@example.com + david@example.com / password123
npm run dev
```

Open http://localhost:3000

---

## Demo accounts (after seeding)

| Role      | Email                  | Password    |
|-----------|------------------------|-------------|
| Patient   | margaret@example.com   | password123 |
| Caregiver | david@example.com      | password123 |

David is already linked to Margaret. Log in as Margaret to see the
patient flow; as David to see the caregiver dashboard and alerts.

---

## Project structure

```
src/
├── app/
│   ├── (auth)/login, register        Auth pages
│   ├── (patient)/                    Patient-facing pages
│   │   ├── dashboard/                Plain-language MetricCards
│   │   ├── log-metric/               Voice + manual entry, offline-first
│   │   ├── history/                  Filterable past readings
│   │   ├── onboarding/               Accessibility prefs (one question at a time)
│   │   └── settings/                 Revisit prefs + generate caregiver invite code
│   ├── (caregiver)/                  Caregiver-facing pages
│   │   ├── caregiver-dashboard/      Patient list + ConnectPatientForm
│   │   ├── caregiver-dashboard/[id]  Read-only patient detail (permission-gated)
│   │   └── alerts/                   Unacknowledged alerts across all linked patients
│   ├── api/
│   │   ├── auth/[...nextauth]        NextAuth handler
│   │   ├── auth/register             New account creation
│   │   ├── metrics                   GET + POST health readings
│   │   ├── profile                   GET + PATCH accessibility prefs
│   │   ├── caregiver/invite          Patient generates invite code
│   │   ├── caregiver/link            Caregiver redeems invite code
│   │   └── alerts/[id]               Acknowledge alert (caregiver or patient)
│   ├── offline/                      Fallback page shown when no cache + no network
│   └── layout.tsx                    Server-side a11y prefs applied before first paint
├── components/
│   ├── ui/
│   │   ├── BigButton                 Accessible button primitive (56px min height)
│   │   ├── MetricCard                Plain-language card with TTS readback button
│   │   ├── VoiceMicButton            Voice input with mandatory confirm-before-save
│   │   ├── ManualMetricForm          Typed fallback for all metric types
│   │   └── OfflineIndicator          Explicit connectivity status (never silent)
│   ├── caregiver/
│   │   ├── ConnectPatientForm        Invite code redemption form
│   │   └── AcknowledgeButton         Client island for acknowledging alerts
│   ├── AuthProvider                  NextAuth SessionProvider boundary
│   ├── PatientNav                    Patient navigation
│   └── CaregiverNav                  Caregiver navigation
├── hooks/
│   ├── useVoiceInput                 Recognition + parsing + TTS in one hook
│   ├── useOfflineStatus              Online state + pending sync count
│   └── useAccessibilityPrefs         Client read of saved a11y profile
├── lib/
│   ├── db.ts                         Prisma singleton
│   ├── auth.ts                       NextAuth config + Credentials provider
│   ├── health/
│   │   ├── thresholds.ts             Default normal ranges lookup table
│   │   ├── plainLanguage.ts          Value → human explanation engine
│   │   ├── metricMeta.ts             Labels, units, input types per metric
│   │   └── queries.ts                Data-access helpers (latest readings, history)
│   ├── voice/
│   │   ├── intentParser.ts           Rule-based speech → structured intent (offline)
│   │   ├── speechRecognition.ts      Web Speech API wrapper
│   │   └── speechSynthesis.ts        TTS wrapper (readback of voice input)
│   ├── offline/
│   │   ├── localStore.ts             IndexedDB via Dexie (write-first store)
│   │   └── syncManager.ts            Background sync with reconnect listeners
│   ├── caregiver/
│   │   └── queries.ts                Permission helpers + linked-patient summaries
│   ├── i18n/
│   │   ├── locales/en.json           All English UI strings
│   │   ├── locales/es.json           All Spanish UI strings
│   │   └── i18n.ts                   Translator factory + interpolation
│   └── validation/
│       └── schemas.ts                Zod schemas for all API inputs
├── types/
│   └── next-auth.d.ts                Session augmentation (typed id + role)
└── middleware.ts                     Centralized auth gate for all protected routes

prisma/
├── schema.prisma                     Full domain model
└── seed.ts                           30 days of realistic demo data

tests/
└── unit/
    ├── intentParser.test.ts           Voice parser: all metric types + edge cases
    ├── plainLanguage.test.ts          Interpretation engine incl. safety assertions
    └── i18n.test.ts                   Translation lookup, fallback, interpolation
```

---

## Key architectural decisions

### Offline-first, not offline-fallback
Every write goes to IndexedDB (Dexie) first and returns immediately. The
server sync happens in the background. A patient in a dead zone sees
"saved" instantly rather than a spinner or error.

### Rule-based intent parsing, not NLP
`intentParser.ts` uses regex + keyword matching. Zero external API calls,
works offline, fully deterministic, debuggable by reading the code.
The output is always predictable — which matters when a misparse could
silently log the wrong blood pressure reading.

### Plain language first, numbers second
`MetricCard` shows the headline sentence ("Your blood pressure is slightly
high") before the number, and the number before any graph. That's the
reverse of every standard charting library default, and deliberately so.

### Permissions enforced at the query layer
`assertCaregiverAccess` is called before any patient data is fetched in
caregiver routes — not after, not in a conditional render. A caregiver
guessing a patient ID in the URL gets a 404, not partially-visible data.

### Accessibility applied before first paint
The root `layout.tsx` fetches the user's `fontSizeScale` and `highContrast`
preference server-side and applies them as inline style / HTML class before
the document is sent. No client-side flash-of-wrong-theme.

---

## Running tests

```bash
npm test                    # unit tests (vitest)
npm run test:e2e            # e2e (Playwright, requires npm run build first)
```

---

## What's intentionally not included

- **SMS/push notifications** — the alerts feed works in-app. Wiring Twilio
  requires an external account and BAA consideration; left as a clear
  extension point rather than a fake stub.
- **HIPAA compliance** — the architecture is disciplined (audit logs,
  encryption-ready, minimal data exposure) but a production health app
  needs a formal compliance review and BAA with any cloud provider.
- **Device/wearable sync** — `MetricSource.DEVICE` exists in the schema
  for future Fitbit/Apple Health integration via their OAuth APIs.
