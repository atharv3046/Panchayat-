-- =====================================================================
-- Panchayat Housing Society App — Phase 2: Fake Sample Data
-- Run this THIRD in Supabase Dashboard -> SQL Editor -> New query.
-- Creates TWO societies so you can verify strict cross-society isolation.
-- =====================================================================

insert into public.societies (id, name, address, city, invite_code)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Shanti Niketan CHS',
    'Plot 14, Sector 7, Kothrud',
    'Pune',
    'SHANTI01'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'Green Valley Residency',
    'Link Road, Borivali West',
    'Mumbai',
    'GREEN02'
  )
on conflict (id) do nothing;

-- Sample bye-laws for Shanti Niketan CHS
insert into public.bye_laws (society_id, clause_number, title, content)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Clause 12(a)',
    'Parking Rules',
    'Each flat is allotted one covered parking slot. Visitor vehicles must be parked only in the marked visitor bays near Gate 2 and cannot remain overnight without prior written permission from the committee.'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'Clause 18(b)',
    'Quiet Hours & Noise',
    'Quiet hours are observed daily from 10:00 PM to 7:00 AM. Renovation drilling or loud music is not permitted during quiet hours or on Sundays after 1:00 PM.'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'Clause 24',
    'Maintenance Dues',
    'Monthly maintenance charges are due on the 10th of every month. Late payments after the grace period attract simple interest as approved by the Annual General Meeting.'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'Clause 31',
    'Domestic Staff & Visitor Entry',
    'All guests, delivery partners, and domestic helpers must check in at the main security gate using a valid pre-approved pass code or resident confirmation.'
  )
on conflict do nothing;

-- Sample service providers (Shanti Niketan CHS)
insert into public.service_providers (society_id, name, category, phone, price_label, rating)
values
  ('11111111-1111-1111-1111-111111111111', 'Ramesh Plumber', 'Plumber', '9820011101', '₹300 visit', 4.8),
  ('11111111-1111-1111-1111-111111111111', 'Suresh Electricals', 'Electrician', '9820011102', '₹250 visit', 4.7),
  ('11111111-1111-1111-1111-111111111111', 'Ganesh Carpentry', 'Carpenter', '9820011103', '₹400 visit', 4.6),
  ('11111111-1111-1111-1111-111111111111', 'FreshHome Deep Clean', 'Cleaning', '9820011104', '₹1,200 / 2BHK', 4.5)
on conflict do nothing;

-- Sample transactions (Shanti Niketan CHS)
insert into public.transactions (society_id, type, category, description, amount, occurred_on)
values
  ('11111111-1111-1111-1111-111111111111', 'income', 'Maintenance', 'Monthly maintenance collection (A-Wing)', 145000.00, '2026-12-05'),
  ('11111111-1111-1111-1111-111111111111', 'income', 'Maintenance', 'Monthly maintenance collection (B-Wing)', 138000.00, '2026-12-08'),
  ('11111111-1111-1111-1111-111111111111', 'expense', 'Security', 'Guard agency invoice — December', 68000.00, '2026-12-10'),
  ('11111111-1111-1111-1111-111111111111', 'expense', 'Electricity', 'Common area & lift electricity bill', 31450.00, '2026-12-12'),
  ('11111111-1111-1111-1111-111111111111', 'expense', 'Repairs', 'B-Wing overhead tank valve replacement', 12800.00, '2026-12-18')
on conflict do nothing;

-- Sample polls (Shanti Niketan CHS)
insert into public.polls (society_id, title, description, options, closes_at)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Install EV charging points in visitor parking?',
    'Add 4 shared slow chargers paid by per-unit usage.',
    '["Yes, install 4 chargers", "Install 2 chargers first", "No, keep parking unchanged"]'::jsonb,
    now() + interval '7 days'
  )
on conflict do nothing;

-- Sample in-app society feed messages for Drama Filter
insert into public.society_messages (society_id, author_name, body, is_announcement)
values
  ('11111111-1111-1111-1111-111111111111', 'Committee Secretary', 'Lift #2 servicing is scheduled this Sunday from 10 AM to 12 PM. Please use Lift #1 or stairs.', true),
  ('11111111-1111-1111-1111-111111111111', 'A-304 Resident', 'Please remind visitors not to block the driveway near Gate 1 during evening school bus drop-off.', false),
  ('11111111-1111-1111-1111-111111111111', 'Treasurer', 'December maintenance receipts are updated in the Accounts tab.', true)
on conflict do nothing;
