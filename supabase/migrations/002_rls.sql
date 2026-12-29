-- =====================================================================
-- Panchayat Housing Society App — Phase 2: Row Level Security (RLS)
-- Run this SECOND in Supabase Dashboard -> SQL Editor -> New query.
--
-- Rules enforced at the database level:
-- 1. Nobody can ever read or edit another society's data.
-- 2. Residents can only view public tickets OR their own private tickets.
-- 3. Staff can only view and update tickets assigned to them.
-- 4. Security can only view and record visitors (nothing else).
-- 5. Only committee admins can approve members, change roles, and manage content.
-- =====================================================================

-- Helper functions (SECURITY DEFINER avoids infinite recursion in RLS)
create or replace function public.my_society_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select society_id from public.profiles where id = auth.uid();
$$;

create or replace function public.my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_approved()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select approval_status = 'approved' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_society_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'admin' and approval_status = 'approved' from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Safe RPC: Join a society using an invite code (user becomes 'pending' resident)
create or replace function public.join_society_by_code(p_invite_code text, p_flat_number text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_society public.societies%rowtype;
  v_profile public.profiles%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  if trim(coalesce(p_flat_number, '')) = '' then
    raise exception 'Flat number is required';
  end if;

  select * into v_society
  from public.societies
  where upper(invite_code) = upper(trim(p_invite_code));

  if v_society.id is null then
    raise exception 'Invalid invite code';
  end if;

  update public.profiles
  set society_id = v_society.id,
      flat_number = upper(trim(p_flat_number)),
      role = 'resident',
      approval_status = 'pending',
      updated_at = now()
  where id = auth.uid()
  returning * into v_profile;

  return v_profile;
end;
$$;

-- Safe RPC: Admin approves member or changes role inside their own society only
create or replace function public.admin_update_member(
  p_member_id uuid,
  p_role public.user_role,
  p_status public.approval_status
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
begin
  if not public.is_society_admin() then
    raise exception 'Only committee admins can manage members';
  end if;

  update public.profiles
  set role = p_role,
      approval_status = p_status,
      updated_at = now()
  where id = p_member_id
    and society_id = public.my_society_id()
  returning * into v_profile;

  if v_profile.id is null then
    raise exception 'Member not found in your society';
  end if;

  return v_profile;
end;
$$;

-- Enable RLS on every table
alter table public.app_settings enable row level security;
alter table public.societies enable row level security;
alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.ticket_history enable row level security;
alter table public.bye_laws enable row level security;
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
alter table public.transactions enable row level security;
alter table public.service_providers enable row level security;
alter table public.visitors enable row level security;
alter table public.society_messages enable row level security;
alter table public.notifications enable row level security;

-- APP SETTINGS: readable by signed-in users, never editable by clients
drop policy if exists "settings_read" on public.app_settings;
create policy "settings_read" on public.app_settings
  for select to authenticated using (true);

-- SOCIETIES: members can only see their own society
drop policy if exists "societies_select_own" on public.societies;
create policy "societies_select_own" on public.societies
  for select to authenticated
  using (id = public.my_society_id());

-- PROFILES: users see own profile; admins see all members in their own society
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or (public.is_society_admin() and society_id = public.my_society_id())
  );

-- Users can update only safe fields on their own profile (role/society/approval locked)
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and society_id is not distinct from (select p.society_id from public.profiles p where p.id = auth.uid())
    and approval_status = (select p.approval_status from public.profiles p where p.id = auth.uid())
  );

-- TICKETS
drop policy if exists "tickets_select" on public.tickets;
create policy "tickets_select" on public.tickets
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and (
      public.my_role() = 'admin'
      or (public.my_role() = 'staff' and assigned_to = auth.uid())
      or (public.my_role() = 'resident' and (not is_private or created_by = auth.uid()))
    )
  );

drop policy if exists "tickets_insert" on public.tickets;
create policy "tickets_insert" on public.tickets
  for insert to authenticated
  with check (
    public.is_approved()
    and society_id = public.my_society_id()
    and created_by = auth.uid()
    and public.my_role() in ('resident', 'admin')
  );

drop policy if exists "tickets_update" on public.tickets;
create policy "tickets_update" on public.tickets
  for update to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and (
      public.my_role() = 'admin'
      or (public.my_role() = 'staff' and assigned_to = auth.uid())
      or (public.my_role() = 'resident' and created_by = auth.uid())
    )
  )
  with check (society_id = public.my_society_id());

-- TICKET COMMENTS (follows parent ticket visibility)
drop policy if exists "ticket_comments_select" on public.ticket_comments;
create policy "ticket_comments_select" on public.ticket_comments
  for select to authenticated
  using (
    exists (
      select 1 from public.tickets t
      where t.id = ticket_comments.ticket_id
    )
  );

drop policy if exists "ticket_comments_insert" on public.ticket_comments;
create policy "ticket_comments_insert" on public.ticket_comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and society_id = public.my_society_id()
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_comments.ticket_id
    )
  );

-- TICKET HISTORY (follows parent ticket visibility)
drop policy if exists "ticket_history_select" on public.ticket_history;
create policy "ticket_history_select" on public.ticket_history
  for select to authenticated
  using (
    exists (
      select 1 from public.tickets t
      where t.id = ticket_history.ticket_id
    )
  );

drop policy if exists "ticket_history_insert" on public.ticket_history;
create policy "ticket_history_insert" on public.ticket_history
  for insert to authenticated
  with check (
    society_id = public.my_society_id()
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_history.ticket_id
    )
  );

-- BYE-LAWS (residents/admin read; admin manages)
drop policy if exists "bye_laws_select" on public.bye_laws;
create policy "bye_laws_select" on public.bye_laws
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and public.my_role() in ('resident', 'admin')
  );

drop policy if exists "bye_laws_admin_all" on public.bye_laws;
create policy "bye_laws_admin_all" on public.bye_laws
  for all to authenticated
  using (public.is_society_admin() and society_id = public.my_society_id())
  with check (public.is_society_admin() and society_id = public.my_society_id());

-- POLLS & VOTES (residents/admin read; one vote per flat enforced by unique index)
drop policy if exists "polls_select" on public.polls;
create policy "polls_select" on public.polls
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and public.my_role() in ('resident', 'admin')
  );

drop policy if exists "polls_admin_all" on public.polls;
create policy "polls_admin_all" on public.polls
  for all to authenticated
  using (public.is_society_admin() and society_id = public.my_society_id())
  with check (public.is_society_admin() and society_id = public.my_society_id());

drop policy if exists "poll_votes_select" on public.poll_votes;
create policy "poll_votes_select" on public.poll_votes
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and public.my_role() in ('resident', 'admin')
  );

drop policy if exists "poll_votes_insert" on public.poll_votes;
create policy "poll_votes_insert" on public.poll_votes
  for insert to authenticated
  with check (
    public.is_approved()
    and society_id = public.my_society_id()
    and voted_by = auth.uid()
    and public.my_role() in ('resident', 'admin')
    and flat_number = (select p.flat_number from public.profiles p where p.id = auth.uid())
  );

-- TRANSACTIONS (residents view; admin manages)
drop policy if exists "transactions_select" on public.transactions;
create policy "transactions_select" on public.transactions
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and public.my_role() in ('resident', 'admin')
  );

drop policy if exists "transactions_admin_all" on public.transactions;
create policy "transactions_admin_all" on public.transactions
  for all to authenticated
  using (public.is_society_admin() and society_id = public.my_society_id())
  with check (public.is_society_admin() and society_id = public.my_society_id());

-- SERVICE PROVIDERS (residents view; admin manages)
drop policy if exists "providers_select" on public.service_providers;
create policy "providers_select" on public.service_providers
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and public.my_role() in ('resident', 'admin')
  );

drop policy if exists "providers_admin_all" on public.service_providers;
create policy "providers_admin_all" on public.service_providers
  for all to authenticated
  using (public.is_society_admin() and society_id = public.my_society_id())
  with check (public.is_society_admin() and society_id = public.my_society_id());

-- VISITORS (strictly creator, same-society security, or same-society admin)
drop policy if exists "visitors_select" on public.visitors;
create policy "visitors_select" on public.visitors
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and (
      public.my_role() in ('admin', 'security')
      or (public.my_role() = 'resident' and created_by = auth.uid())
    )
  );

drop policy if exists "visitors_insert" on public.visitors;
create policy "visitors_insert" on public.visitors
  for insert to authenticated
  with check (
    public.is_approved()
    and society_id = public.my_society_id()
    and public.my_role() in ('resident', 'admin', 'security')
  );

drop policy if exists "visitors_update" on public.visitors;
create policy "visitors_update" on public.visitors
  for update to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and (
      public.my_role() in ('admin', 'security')
      or (public.my_role() = 'resident' and created_by = auth.uid())
    )
  )
  with check (society_id = public.my_society_id());

-- SOCIETY MESSAGES (in-app feed for Drama Filter)
drop policy if exists "messages_select" on public.society_messages;
create policy "messages_select" on public.society_messages
  for select to authenticated
  using (
    public.is_approved()
    and society_id = public.my_society_id()
    and public.my_role() in ('resident', 'admin')
  );

drop policy if exists "messages_insert" on public.society_messages;
create policy "messages_insert" on public.society_messages
  for insert to authenticated
  with check (
    public.is_approved()
    and society_id = public.my_society_id()
    and author_id = auth.uid()
    and public.my_role() in ('resident', 'admin')
  );

-- NOTIFICATIONS (only the owner sees or marks read)
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
