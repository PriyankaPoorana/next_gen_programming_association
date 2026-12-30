create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  country text not null,
  age smallint not null check (age between 5 and 120),
  gender text,
  student_status text not null check (
    student_status in ('school', 'college', 'working', 'other')
  ),
  school_standard text,
  college_year text,
  occupation text,
  programming_languages text[] not null
    check (cardinality(programming_languages) between 1 and 7),
  whatsapp_number text,
  guardian_consent boolean not null default false,
  privacy_consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint student_profile_study_or_work_details check (
    (student_status = 'school'
      and nullif(trim(school_standard), '') is not null
      and college_year is null
      and occupation is null)
    or
    (student_status = 'college'
      and school_standard is null
      and nullif(trim(college_year), '') is not null
      and occupation is null)
    or
    (student_status in ('working', 'other')
      and school_standard is null
      and college_year is null
      and nullif(trim(occupation), '') is not null)
  ),
  constraint student_profile_minor_consent check (
    age >= 18 or guardian_consent
  )
);

alter table public.student_profiles enable row level security;
revoke all on table public.student_profiles from anon, authenticated;
grant select on table public.student_profiles to authenticated;

drop policy if exists "Students can read their own profile"
  on public.student_profiles;
create policy "Students can read their own profile"
  on public.student_profiles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.create_student_profile_from_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  metadata jsonb := new.raw_user_meta_data;
begin
  if coalesce((metadata ->> 'privacy_consent')::boolean, false) is not true then
    raise exception 'Privacy notice consent is required';
  end if;

  insert into public.student_profiles (
    user_id,
    full_name,
    country,
    age,
    gender,
    student_status,
    school_standard,
    college_year,
    occupation,
    programming_languages,
    whatsapp_number,
    guardian_consent,
    privacy_consent_at
  )
  values (
    new.id,
    metadata ->> 'full_name',
    metadata ->> 'country',
    (metadata ->> 'age')::smallint,
    nullif(metadata ->> 'gender', ''),
    metadata ->> 'student_status',
    nullif(metadata ->> 'school_standard', ''),
    nullif(metadata ->> 'college_year', ''),
    nullif(metadata ->> 'occupation', ''),
    array(
      select jsonb_array_elements_text(
        coalesce(metadata -> 'programming_languages', '[]'::jsonb)
      )
    ),
    nullif(metadata ->> 'whatsapp_number', ''),
    coalesce((metadata ->> 'guardian_consent')::boolean, false),
    now()
  );

  return new;
end;
$$;

revoke all on function public.create_student_profile_from_signup()
  from public, anon, authenticated;

drop trigger if exists on_auth_user_created_student_profile on auth.users;
create trigger on_auth_user_created_student_profile
  after insert on auth.users
  for each row execute procedure public.create_student_profile_from_signup();
