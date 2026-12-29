# Plan (approved 2026-12-24)

## Rules for every phase
1. Test access rules as Admin, Office and Technician, including direct data requests, not only the screens.
2. The technician update function must check the visit is assigned to the logged-in technician, and allow changes to status and notes only.
3. Keep secret keys out of browser code and Git.

## Decisions
- One company. Roles: admin, office, technician. No customer login. Public sign-up off.
- A customer has many properties; a property has equipment.
- A contract belongs to one customer, covers one or more of their properties, lasts 12 months, and has a number of visits per property per year.
- Activating a contract creates its visits. Office staff adjust dates and assign technicians.
- Renewals flagged at 60, 30 and 7 days, plus overdue. Renewing makes a new contract linked to the old one. No automatic emails.
- Price only; no invoices or payments. No photos or signatures yet.
- US-style dummy data, dates relative to the day it is loaded.
- Deploy to Vercel and Supabase free tiers with a demo login per role.
- Work in small steps and explain simply: the learner is new to React, SQL and Supabase.

## Tables
profiles, customers, properties, equipment, contracts, contract_properties, visits, visit_checklist_items

- Contract status: draft, active, cancelled. Expiring/expired are calculated from the end date.
- Only drafts can be edited. Active contracts can be cancelled, which cancels upcoming visits. Admin can delete drafts and cancelled contracts with no completed visits.
- Contract status and visits are changed only through database functions (staff edit visit date, technician, status and notes directly).
- Technicians see only their own non-cancelled visits and the linked customer (whole record, so no prices in customer notes), property, equipment and checklist. They write only through update_my_visit and set_checklist_item, which check the assignment.
- Renewal and lost status change only through renew_contract and mark_contract_lost. One non-cancelled renewal per contract. A renewal draft must be deleted (Admin) before marking lost.
- Second demo technician: technician2@example.com.
- A contract counts as renewed once its replacement is active. A lost renewal stores a date and reason.
- Visit status: planned, scheduled, completed, missed, cancelled.

## Access rules (Row Level Security)
| Data | Admin | Office | Technician |
|---|---|---|---|
| Customers, properties, equipment | view, add, edit | view, add, edit | view only those linked to own visits |
| Contracts and prices | view, add, edit | view, add, edit | none |
| Visits | view, add, edit | view, add, edit | view own; update status and notes via function |
| Checklists | view, add, edit | view, add, edit | view and tick own |
| Staff list | view | own profile and technicians | own profile |
| Delete mistakes (e.g. draft contracts) | yes | no | no |

Logged-out visitors see nothing. Roles are changed only in the Supabase dashboard.

## Screens
Login, Dashboard, Customers, Customer details, Contracts, Contract details, Schedule, Renewals, Team (admin), My Visits (technician)

## Phases
- [x] 0. Setup (a page opens locally; Supabase account and project exist)
- [x] 1. Login and the three roles
- [x] 2. Customers, properties, equipment
- [x] 3. Contracts and automatic visit creation
- [x] 4. Schedule and My Visits
- [x] 5. Renewals and dashboard
- [ ] 6. Demo reset, access tests, deploy
