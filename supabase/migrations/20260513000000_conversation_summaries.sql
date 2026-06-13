create table if not exists public.conversation_summaries (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  section text not null default 'main',
  summary text not null,
  created_at timestamptz not null default now()
);
create index if not exists conversation_summaries_device_idx
  on public.conversation_summaries (device_id, created_at desc);
alter table public.conversation_summaries enable row level security;
create policy "summaries_select_all" on public.conversation_summaries for select using (true);
create policy "summaries_insert_all" on public.conversation_summaries for insert with check (true);
