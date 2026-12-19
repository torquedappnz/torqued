# MechanicDesk import

The booking widget first built alongside this was removed: workshops already have the Public Booking Link (Settings). Migration 088 still creates its tables, which are unused.

## Before this goes live

1. Deploy the code, then run `supabase/migrations/088_workshop_import_and_booking_widget.sql` in the Supabase SQL editor.
2. Check the `migrations` storage bucket exists and is private. The free Supabase plan caps files at 50 MB, below the 200 MB the wizard allows.
3. Get one real MechanicDesk export (a friendly workshop, or a trial account with dummy data). The column names in `src/lib/migration/sources/mechanicdesk/defaultMaps.ts` are **guesses**. Until then workshops may have to match columns by hand.
4. Add the clause below to the Mechanic Platform Agreement (not done: it changes what workshops sign).
5. Say in the Privacy Policy where data is stored. The Supabase project is in **Tokyo (ap-northeast-1)**.

## Draft agreement clause (for review)

> **Imported data.** Where the Workshop uploads records from another system, the Workshop confirms it is authorised to do so and that it remains responsible for that personal information under the Privacy Act 2020. Torqued holds imported records on the Workshop's behalf, uses them only to provide the platform to that Workshop, does not show them to other workshops or customers, and deletes uploaded files within 30 days of the upload. The Workshop may undo an import within 14 days, and may ask Torqued to delete or export imported records at any time.

## How it differs from the spec

| Spec | Built | Why |
| --- | --- | --- |
| Supabase Edge Functions | Express server on Vercel | The app has no Edge Functions. |
| Columns on shared `customers`, `vehicles`, `jobs`… | New private `workshop_*` tables | `vehicles` is one public table shared by everyone; `customers`/`jobs` don't exist. Stock goes into the existing `mechanic_parts`. |
| papaparse, SheetJS | Small readers on `fflate` | No new downloads. Old `.xls` isn't read; CSV, `.xlsx` and zip are. |
| Background job | One request that can resume | Large imports continue in further calls, so the page must stay open. |
| Match customers by email, then phone | Also requires the names to agree | Families and small firms share numbers. Differences are listed as warnings. |

## Not built

- CarJam lookup.
- Screenshots in the export instructions.
- Job types are imported but not shown anywhere yet.

## Testing

`npm test` runs the parser tests on **made-up** files in `fixtures/`.
