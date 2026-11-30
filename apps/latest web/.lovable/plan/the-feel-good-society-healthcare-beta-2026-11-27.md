# The Feel Good Society healthcare beta

## Goal

Build the uploaded brief into a functioning, secure healthcare app while preserving the existing Challenge, Clinic, sign-in, approval, contact and private-document flows. Use the SANA screenshots for functional inspiration only. Keep the confirmed pink, off-white, red, black and white palette; do not add gold or warm stone.

Live client areas must contain only real client records. Fictional data stays in a separate demonstration environment.

## Existing foundation to preserve

- Separate Challenge and Clinic approvals, including database and storage enforcement.
- Existing Challenge onboarding, daily habits, mindset library, transformation tools and completion flow.
- Clinic document buttons and administrator uploads for pathology, treatment plans and personalised supplements.
- Existing authentication, password recovery, contact buttons and public pages.
- Current brand typography, colours and Clinic naming.

The current database has no clinical intake, monthly check-in, versioned treatment-plan, supplement-regime, biomarker, appointment, messaging or audit-log tables. Those features need real backend development rather than additional placeholder screens.

## Implementation phases

### Phase 1: Entry experience and clinical foundation

- Add the uploaded 2.2-second founder animation as an initial branded loading experience, optimised for mobile, shown once per session rather than on every page change, with a static reduced-motion alternative.
- Refine welcome, sign-in and post-sign-in transitions without weakening existing area approvals.
- Add explicitly assigned practitioner access and role-aware navigation; keep practitioner entry discreet.
- Create the personalised Clinic home using real records only, prioritising outstanding forms, next steps, current plan, results, supplements, appointments and messages when those features become available.
- Establish consent, audit, clinical-review and demo-isolation foundations.

### Phase 2: Complete intake and monthly check-in journey

- Convert all 34 pages of the Health & Wellness Intake Form into the original eight-step digital flow, preserving every question, option, instruction, conditional section and consent declaration.
- Include autosave, save-and-resume, progress, validation, repeatable medication/supplement rows, rating scales, date/time inputs, Bristol Stool Chart selection, conditional reproductive-health questions, family health, signature and submission confirmation.
- Store the complete original responses and generate a structured practitioner summary. Flag safety concerns for review without diagnosis.
- Convert the complete Monthly Health Check-In, including its exact scale directions and emergency disclaimer. Auto-fill identity, reporting month and completion date.
- Add monthly history, comparable trends, review requests and clinical flags for worsening symptoms, unwanted effects and medication changes. Never treat a higher stress score as an improvement.
- Add practitioner submission/review queues and notifications once an approved sender is configured.

### Phase 3: Plans, supplements and documents

- Build practitioner-created treatment plans with draft, approve, publish and archive states, client-safe notes, milestones and complete version history.
- Build personalised supplement regimes with ingredients, doses, units, timing, reasons, start/review dates, refill dates and daily adherence.
- Require practitioner approval before any formulation or plan becomes visible to a client.
- Expand the existing private document library with categories, dates, versions and completed form records.

### Phase 4: Results, testing and daily health tracking

- Add real pathology and health results with units, collection dates, laboratory ranges, separate practitioner targets, history, trends and practitioner interpretation.
- Add the testing journey from recommendation through review and recommendations, including referrals, uploads, instructions and retesting.
- Add optional practitioner-configured daily tracking and distinguish manual entries from device data.
- Build infrastructure for a configurable Feel Good Score only; do not invent or publish a clinical scoring methodology.

### Phase 5: Appointments, messaging and notifications

- Assess and then connect Cal.com booking and Zoom consultations using approved credentials, exact callback URLs and verified webhooks.
- Add secure client/practitioner messaging, attachments, unread states and emergency/response-time disclaimers.
- Add reminder and notification workflows without identifiable health details in unsecured previews.

### Phase 6: Academy, shop and wearables

- Build the Good Health Academy with practitioner recommendations, categories, saved items and progress.
- Assess Shopify integration for approved recommendations, orders, subscriptions, fulfilment and tracking.
- Add wearable connection infrastructure only after consent, vendor approval and privacy review. Apple Health and Android Health Connect require native mobile capabilities; cloud wearable APIs require separate credentials and vendor-specific approval. Do not show integrations as connected until verified.

### Phase 7: Practitioner workspace and beta hardening

- Consolidate client search, timelines, intake/check-in reviews, safety flags, plans, results, adherence, appointments, testing, documents, messages and tasks into one practitioner workspace.
- Test complete client and practitioner journeys with fictional accounts, including permissions, conditional forms, persistence, loading/error/empty states and mobile/desktop layouts.
- Document every remaining dependency and do not mark interface-only work as complete.

## Security and infrastructure constraints

- The current cloud connection region is `ap-northeast-2`, not Australia. Australian residency for identifiable health data and backups is therefore a release-blocking infrastructure decision, not something a UI change can solve.
- Current managed backups are daily database snapshots with roughly 14 days retention; storage files and point-in-time recovery are not covered. A separate recovery decision is needed for clinical documents.
- Apply owner and explicitly assigned practitioner/admin permissions through database policies and private storage on every new table and bucket.
- Protect Medicare and identification fields, consent records, audit logs and version history. Never place passwords or private keys in chat or source code.
- Do not send identifiable health information to external AI services without approved infrastructure, privacy assessment and consent.
- Email recovery codes and clinical notifications still need a configured sending domain. External services may require paid accounts, developer review and native app distribution.

## Technical approach

- Reuse the current TanStack Start routes, components and server-function pattern; use public server routes only for verified external callbacks.
- Add new clinical tables with restrictive owner/practitioner policies, audited privileged writes and private storage. Keep new records separate from Challenge demo content.
- Model form definitions as typed, versioned data so every source question and conditional rule is testable and future document changes do not silently alter submitted records.
- Add focused tests for form completion/validation, resume, conditional visibility, stress-score direction, safety flags, plan publication, client/practitioner permissions and document access.
- Verify each phase through the real signed-in flow before moving on.
