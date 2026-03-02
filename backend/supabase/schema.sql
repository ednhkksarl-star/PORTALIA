-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- PROFILES (Users)
create table profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text,
  full_name text,
  role text check (role in ('admin_national', 'admin_provincial', 'chef_service', 'agent_accueil', 'agent_courrier', 'securite', 'dpo', 'auditeur')),
  entity_id uuid, -- Reference to an entity (province, commune, service)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ENTITIES (Hierarchy)
create table entities (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  type text check (type in ('national', 'province', 'commune', 'service')),
  parent_id uuid references entities(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- VISITORS
create table visitors (
  id uuid default uuid_generate_v4() primary key,
  full_name text not null,
  company text,
  id_type text, -- CNI, Passport, etc.
  id_number text,
  host_name text, -- Name of the person they are visiting
  purpose text,
  status text check (status in ('present', 'departed', 'expected')) default 'expected',
  check_in_time timestamp with time zone,
  check_out_time timestamp with time zone,
  created_by uuid references auth.users(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- MAIL (Courriers)
create table mail_entries (
  id uuid default uuid_generate_v4() primary key,
  reference_number text unique not null,
  type text check (type in ('incoming', 'outgoing')),
  classification text check (classification in ('public', 'confidentiel', 'secret')),
  subject text not null,
  sender text,
  recipient text,
  status text default 'registered', -- registered, assigned, processed, closed
  assigned_to uuid references profiles(id),
  created_by uuid references auth.users(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- MISSIONS (Ordres de Mission)
create table missions (
  id uuid default uuid_generate_v4() primary key,
  agent_id uuid references profiles(id),
  objective text not null,
  locations text[], -- Array of locations
  start_date date,
  end_date date,
  status text default 'draft', -- draft, submitted, approved, rejected, closed
  classification text check (classification in ('public', 'confidentiel', 'secret')),
  risk_level text,
  budget_estimated numeric,
  created_by uuid references auth.users(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS POLICIES (Basic examples, to be refined)
alter table profiles enable row level security;
alter table visitors enable row level security;
alter table mail_entries enable row level security;
alter table missions enable row level security;

-- Profiles: Users can view their own profile
create policy "Users can view own profile" on profiles
  for select using (auth.uid() = id);

-- Visitors: Authenticated users can view visitors
create policy "Authenticated users can view visitors" on visitors
  for select using (auth.role() = 'authenticated');

-- Mail: Authenticated users can view mail
create policy "Authenticated users can view mail" on mail_entries
  for select using (auth.role() = 'authenticated');

-- Missions: Users can view missions they created or are assigned to
create policy "Users can view own missions" on missions
  for select using (auth.uid() = created_by or auth.uid() = agent_id);
