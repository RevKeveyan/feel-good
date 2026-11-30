<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Store all per-client clinic PDFs as document kinds in `client_documents` and the private `clinic-docs` bucket; owner reads and admin uploads must remain enforced by RLS.
- Store independent app-area approvals in `app_area_access`; route entry checks and restrictive data/storage policies must both enforce approval so direct URLs and API calls cannot bypass it.
- Send successful sign-ins to `/app`, the signed-in area chooser; admin management remains reachable without member-area approval so administrators can review registrations.
- Administrator assignment must be an explicitly authorized operation; never let the first signed-in visitor claim administrator access because it bypasses registration approvals.
- Keep password recovery on the public `/reset-password` page using Cloud Auth sessions and `updateUser`, so passwords never enter chat or project secrets.
- Verify emailed recovery codes with Cloud Auth `verifyOtp` using `type: "recovery"`; never generate or store app-owned reset codes.
- Keep versioned clinical intake and monthly check-in records owner-only after Clinic approval; administrators and explicitly assigned practitioners review them through RLS-protected clinical tables, with private review notes and audit events. Block self-review in both server actions and RLS so practitioner-clients cannot review their own submissions.
- Keep preview interactions local and require an isolated demo backend for mock-account writes, so fictional health data never enters live client records.
- Share clinical presentation views between signed-in screens and the public preview, injecting local callbacks and fictional data in preview so it cannot read or write client records.
- Clinic care hub data (treatment_plans versions, plan_supplements, lab_results, supplement_doses, appointment_requests, clinic_messages) is managed only by admins/assigned practitioners via has_clinical_access and never for themselves; clients read published plans only, so drafts stay private until publish.
- Outside integrations (shop, wearables, calendar, email notifications) stay unconnected until assessed in docs/integrations-assessment.md, so nothing appears connected that is not.
- Read pathology PDFs locally with PDF.js and require explicit practitioner review before authenticated result imports; extraction must not invent clinical interpretations or send reports to an AI provider.
- Store daily plan habit completions by published plan, habit index and local date with Clinic approval RLS, so they remain separate from Challenge habits.
- Share product detail editors and report import controls with local-only preview callbacks, so new practitioner workflows can be inspected without touching client records.
- Derive Clinic check-in availability through a caller-scoped database function and enforce dates and submission immutability in triggers, so direct API writes cannot bypass form locks.
- Store client uploads as unique client-upload document kinds in the existing private Clinic bucket, so original practitioner documents retain their administrator-only write paths.
- Keep reminder preferences owner-scoped and show delivery as inactive until a push provider is connected, so saving a time never implies working phone alerts.
- Keep shared Library PDFs in a separate private bucket with administrator-only writes and Clinic-approved reads, so educational resources never inherit personal-document access.
- Share Library presentation with local-only preview callbacks, so preview uploads cannot reach the live backend.
- Persist preview Library PDF blobs and edited metadata in browser IndexedDB, never live storage, so navigating away or reloading preserves local examples.
- Start the intro countdown after its image loads, so slow connections do not skip the opening animation.

- Library PDF renames are admin-only via a column-level UPDATE(title, description) grant plus admin RLS policy, so clients can never rename or delete shared resources.
- Keep monitoring client/date filters in the shared presentation over already-authorised loaded activity, so preview stays local and filtering cannot widen practitioner access.

- Use shared client search and date predicates over already-authorised lists, with Australian calendar dates for timestamp filters, so preview and signed-in filtering behave consistently without changing permissions.

- Store extra Clinic habits and their date-keyed ticks separately from published plan goals, so clients and assigned practitioners can add habits without rewriting prescribed plans or historical goal indices.
- Clinic custom habit edits/deletes go through server functions that recheck clinic approval or clinical access, plus matching RLS, so clients and assigned practitioners can manage added habits only.
- Generate Clinic form and filtered habit-report PDFs locally from already-authorised loaded data, excluding private review notes; prepare before the download/share click to preserve iOS user activation.
- Share Challenge return navigation with local preview callbacks and signed-in router links, so preview navigation never leaves fictional screens and Clinic entry still enforces approval/intake routing.
- Use shared destination buttons for Challenge screen navigation with optional local callbacks, so signed-in and preview destinations stay consistent.
- Redirect `/` to `/app` through TanStack Router so the existing protected app layout owns sign-in checks and the main address stays usable.
- Size shared client date-filter columns by their container width, stacking below 320px of available space so native date fields stay readable inside app panels on every device.
