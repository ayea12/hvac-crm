# HVAC Maintenance CRM

Portfolio project: maintenance contracts, visits and renewals for an HVAC company.
Built with Next.js, TypeScript, Tailwind and Supabase. **All data is invented.**

## Run it on your computer

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase values
3. `npm run dev`
4. Open http://localhost:3000

## Set up logins (once)

1. In Supabase, turn off **Allow new users to sign up**.
2. Run `supabase/migrations/001_profiles.sql` in the SQL Editor.
3. Under Authentication > Users, create `admin@example.com`, `office@example.com` and `technician@example.com` (tick Auto Confirm User).
4. Run `supabase/demo/001_demo_profiles.sql` in the SQL Editor.

## Set up customers

Run `supabase/migrations/002_customers.sql`, then `supabase/demo/002_demo_customers.sql`, in the SQL Editor.

## Set up contracts

Run `supabase/migrations/003_contracts.sql`, then `supabase/demo/003_demo_contracts.sql`, in the SQL Editor.

## Set up visits

1. Create `technician2@example.com` under Authentication > Users (tick Auto Confirm User).
2. Run `supabase/migrations/004_visits.sql`, then `supabase/demo/004_demo_visits.sql`, in the SQL Editor.

## Set up renewals

Run `supabase/migrations/005_renewals.sql` in the SQL Editor.

## Test the access rules

Copy `.env.test.example` to `.env.test.local` and add the demo passwords. Then:

- `npm run test:access` sends direct data requests as each role
- `npm run test:screens` requests every screen as each role (needs `npm run dev` running)

See [docs/PLAN.md](docs/PLAN.md) for the plan and rules.
