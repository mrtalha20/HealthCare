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



