# HVAC Maintenance CRM

A CRM for an HVAC and maintenance company serving homes and businesses. It keeps
track of maintenance contracts, the visits they promise, and the renewals that
are coming up.

**Live demo:** https://hvac-crm-tan.vercel.app

**This is a portfolio project. Every customer, person and number in it is invented.**

Demo login available on request.\
Contact me on [LinkedIn](https://www.linkedin.com/in/ayesha-fatima-0379aa223/)

![Dashboard](docs/screenshots/dashboard.png)

## What it does

- **Customers** with their properties and equipment
- **Contracts** that last 12 months; activating one creates its visits
- **Schedule** for assigning visits to technicians
- **Renewals** grouped by how soon they end, with "renew" and "mark as lost"
- **My Visits**, a phone-friendly view where technicians tick a checklist and add notes
- **Dashboard** with key numbers, visits per week and work per technician
- **Search, filters and pagination** to find records in long lists

## Who can do what

| Role | Can do |
|---|---|
| Admin | Everything, including deleting mistakes and viewing the team |
| Office | Manage customers, contracts, the schedule and renewals |
| Technician | See only their own visits and the related customer; update status, notes and checklist. No contracts or prices |

## Screenshots

| Customer | Contracts |
|---|---|
| ![Customer details](docs/screenshots/customer.png) | ![Contracts](docs/screenshots/contracts.png) |

| Schedule | Renewals |
|---|---|
| ![Schedule](docs/screenshots/schedule.png) | ![Renewals](docs/screenshots/renewals.png) |

**Technician, on a phone**

<p>
  <img src="docs/screenshots/technician-visits.png" alt="A technician's visit list" width="260">
  <img src="docs/screenshots/technician-visit.png" alt="A visit with its checklist" width="260">
</p>

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS and Supabase (database and
login).

## How I built it

I built this with Claude Code. I chose the features, reviewed the plans, ran the
database scripts in Supabase and checked the results.

## How the data is protected

The rules live in the database, so they hold even if someone skips the app and
sends a request directly.

- **Row Level Security** decides which rows each role can read or change.
- **Database functions** handle the sensitive steps (activating, renewing and
  technician updates). Each one checks who is calling.
- **No duplicates:** activating or renewing twice creates nothing extra.
- **Public sign-up is off**, and roles can't be changed through the app.
- The app uses only Supabase's publishable key. No secret key is used anywhere.

## Tests

Automated checks sign in as each role and try both allowed and forbidden
actions, on the screens and with direct data requests.

```bash
npm run test:access    # direct data requests
npm run test:screens   # every screen (needs "npm run dev" running)
```

Copy `.env.test.example` to `.env.test.local` and add your own demo passwords
first. The tests create temporary records and remove them, so run them only on a
demo database.

## Run it yourself

You need Node.js 20.9 or newer and a free Supabase project.

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env.local` and add your Supabase project URL and
   publishable key.
3. In Supabase, turn off **Allow new users to sign up**.
4. In the SQL Editor, run the files in `supabase/migrations/` in number order.
5. Under **Authentication > Users**, create these users with **Auto Confirm User**
   ticked, choosing your own passwords:
   `admin@example.com`, `office@example.com`, `technician@example.com`,
   `technician2@example.com`
6. In the SQL Editor, run `001_demo_profiles.sql` to `004_demo_visits.sql` from
   `supabase/demo/`, in number order.
7. Run `supabase/demo/reset.sql` for a full, realistic set of demo data.
8. Start the app with `npm run dev` and open http://localhost:3000.

### Resetting the demo data

Dates are counted from the day you run the script, so reset before showing the
project to someone. Run `supabase/demo/reset_preview.sql` first: it lists what
will be deleted and changes nothing. Then run `supabase/demo/reset.sql`. It only
touches the demo customers, and if any step fails, nothing changes.

## Not included yet

Invoices and payments, automatic emails, photos, customer signatures, a customer
login, and support for more than one company.

## What I learned

- Designing linked tables for customers, contracts and visits
- Why access rules belong in the database, not only in the screens
- Testing what a role *can't* do, not just what it can
- Making one design work on both desktop and phone

The original plan is in [docs/PLAN.md](docs/PLAN.md).
