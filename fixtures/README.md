# Import fixtures

`mechanicdesk/synthetic/` is **made up** — invented people, plates and column names. It tests the
parser's behaviour, not MechanicDesk's real layout.

Still needed: one real export (from a workshop, or a MechanicDesk trial account with dummy data),
anonymised, in `mechanicdesk/real/`. Then update `src/lib/migration/sources/mechanicdesk/defaultMaps.ts`.
