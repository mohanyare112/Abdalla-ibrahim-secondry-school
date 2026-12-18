-- ABDALLA IBRAHIM SECONDARY SCHOOL
-- Run this entire file once in Supabase SQL Editor on your NEW project.
create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('admin','student','student_affairs','financial','teacher');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  login_id text unique not null,
  full_name text not null,
  role public.app_role not null default 'student',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  class_name text unique not null check (class_name in ('F1','F2','F3','F4'))
);
insert into public.classes(class_name) values ('F1'),('F2'),('F3'),('F4') on conflict do nothing;

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  subject_name text unique not null
);
insert into public.subjects(subject_name) values
('English'),('Somali'),('Arabic'),('Islamic'),('History'),('Geography'),
('Chemistry'),('Biology'),('Physics'),('Mathematics'),('ICT')
on conflict do nothing;

create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  year integer unique not null,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.student_id_counters (
  admission_year integer primary key,
  last_number integer not null default 0
);

create or replace function public.next_student_login_id(p_year integer)
returns text language plpgsql security definer set search_path=public as $$
declare n integer; yy text;
begin
  insert into public.student_id_counters(admission_year,last_number)
  values(p_year,0) on conflict(admission_year) do nothing;
  update public.student_id_counters set last_number=last_number+1
    where admission_year=p_year returning last_number into n;
  yy := right(p_year::text,2);
  return 'AISS'||yy||lpad(n::text,3,'0');
end $$;

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique not null references public.profiles(id) on delete restrict,
  class_name text not null references public.classes(class_name),
  admission_year integer not null,
  gender text,
  parent_name text,
  parent_phone text,
  status text not null default 'active' check(status in ('active','graduated','withdrawn','suspended')),
  created_at timestamptz not null default now()
);

create table if not exists public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  class_name text not null references public.classes(class_name),
  subject_name text not null references public.subjects(subject_name),
  unique(teacher_id,class_name,subject_name)
);

create table if not exists public.mark_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id),
  class_name text not null references public.classes(class_name),
  subject_name text not null default 'General',
  exam_stage text not null check(exam_stage in ('first_monthly','midterm_exam','second_monthly','final_exam')),
  score numeric(5,2) not null check(score>=0 and score<=80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(student_id,subject_name,exam_stage)
);

create table if not exists public.exam_publications (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  exam_stage text not null,
  published boolean not null default true,
  published_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(class_name,exam_stage)
);

create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  exam_stage text not null,
  subject_name text not null default 'Overall',
  score numeric(6,2),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique(student_id,exam_stage,subject_name)
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  attendance_date date not null,
  status text not null check(status in ('present','absent','late','excused')),
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(student_id,attendance_date)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id),
  amount numeric(12,2) not null check(amount>0),
  payment_date date not null default current_date,
  description text,
  category text default 'school_fees',
  receipt_no text unique default ('AISS-R-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  amount numeric(12,2) not null check(amount>0),
  expense_date date not null default current_date,
  description text not null,
  category text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.fee_assessments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  academic_year integer not null,
  total_due numeric(12,2) not null check(total_due>=0),
  created_at timestamptz not null default now(),
  unique(student_id,academic_year)
);

create or replace view public.student_fee_balances as
select f.student_id, f.total_due,
  coalesce((select sum(p.amount) from public.payments p where p.student_id=f.student_id),0) as total_paid,
  f.total_due-coalesce((select sum(p.amount) from public.payments p where p.student_id=f.student_id),0) as balance
from public.fee_assessments f;

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  table_name text,
  record_id text,
  created_at timestamptz not null default now()
);

create or replace function public.current_role()
returns text language sql stable security definer set search_path=public as $$
  select role::text from public.profiles where id=auth.uid() and active=true
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(public.current_role()='admin',false)
$$;

create or replace function public.is_affairs_or_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(public.current_role() in ('admin','student_affairs'),false)
$$;

create or replace function public.is_finance_or_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(public.current_role() in ('admin','financial'),false)
$$;

create or replace function public.is_teacher_or_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(public.current_role() in ('admin','teacher'),false)
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.academic_years enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.mark_entries enable row level security;
alter table public.exam_publications enable row level security;
alter table public.exam_results enable row level security;
alter table public.attendance enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.fee_assessments enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "profiles own or admin" on public.profiles;
create policy "profiles own or authorized department" on public.profiles for select to authenticated
using (
  id=auth.uid() or public.is_admin() or public.current_role() in ('student_affairs','financial')
  or (public.current_role()='teacher' and exists(
    select 1 from public.students s join public.teacher_assignments ta
      on ta.class_name=s.class_name and ta.teacher_id=auth.uid()
    where s.profile_id=profiles.id
  ))
);
create policy "admin updates profiles" on public.profiles for update to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "students view scoped" on public.students for select to authenticated
using (public.is_admin() or public.is_affairs_or_admin() or public.current_role()='financial' or profile_id=auth.uid()
  or exists(select 1 from public.teacher_assignments ta
    where ta.teacher_id=auth.uid() and ta.class_name=students.class_name));
create policy "affairs insert students" on public.students for insert to authenticated
with check(public.is_affairs_or_admin());
create policy "affairs update students" on public.students for update to authenticated
using(public.is_affairs_or_admin()) with check(public.is_affairs_or_admin());

create policy "classes read" on public.classes for select to authenticated using(true);
create policy "subjects read" on public.subjects for select to authenticated using(true);
create policy "admin academic years" on public.academic_years for all to authenticated using(public.is_admin()) with check(public.is_admin());

create policy "assignments scoped" on public.teacher_assignments for select to authenticated
using(public.is_admin() or teacher_id=auth.uid());
create policy "admin manage assignments" on public.teacher_assignments for all to authenticated
using(public.is_admin()) with check(public.is_admin());

create policy "marks scoped read" on public.mark_entries for select to authenticated
using(public.is_admin() or teacher_id=auth.uid() or exists(select 1 from public.students s where s.id=student_id and s.profile_id=auth.uid()));
create policy "teacher insert marks" on public.mark_entries for insert to authenticated
with check(public.current_role()='teacher' and teacher_id=auth.uid() and exists(
 select 1 from public.teacher_assignments ta where ta.teacher_id=auth.uid()
 and ta.class_name=mark_entries.class_name and ta.subject_name=mark_entries.subject_name));
create policy "teacher update own marks" on public.mark_entries for update to authenticated
using(public.current_role()='teacher' and teacher_id=auth.uid()) with check(public.current_role()='teacher' and teacher_id=auth.uid());

create policy "exam results visible when published" on public.exam_results for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.students s
    where s.id=exam_results.student_id and (
      public.current_role()='student_affairs'
      or exists(select 1 from public.teacher_assignments ta
        where ta.teacher_id=auth.uid() and ta.class_name=s.class_name)
      or (
        s.profile_id=auth.uid()
        and exists(
          select 1 from public.exam_publications ep
          where ep.class_name=s.class_name and ep.published=true
          and ep.exam_stage=case exam_results.exam_stage
            when 'first_monthly' then 'first_monthly'
            when 'midterm_total' then 'midterm_exam'
            when 'second_monthly' then 'second_monthly'
            when 'final_total' then 'final_exam'
            when 'final_average' then 'final_exam'
            else 'not_published'
          end
        )
      )
    )
  )
);
create policy "publication read" on public.exam_publications for select to authenticated using(true);
create policy "admin publish" on public.exam_publications for all to authenticated using(public.is_admin()) with check(public.is_admin());

create policy "attendance scoped" on public.attendance for select to authenticated
using(public.is_admin() or public.is_affairs_or_admin() or exists(select 1 from public.students s where s.id=student_id and s.profile_id=auth.uid()));
create policy "affairs attendance insert" on public.attendance for insert to authenticated
with check(public.current_role()='student_affairs' and recorded_by=auth.uid());
create policy "affairs attendance update" on public.attendance for update to authenticated
using(public.current_role()='student_affairs') with check(public.current_role()='student_affairs');

create policy "payments scoped" on public.payments for select to authenticated
using(public.is_admin() or public.is_finance_or_admin() or exists(select 1 from public.students s where s.id=student_id and s.profile_id=auth.uid()));
create policy "finance insert payments" on public.payments for insert to authenticated
with check(public.current_role()='financial' and recorded_by=auth.uid());
create policy "finance manage payments" on public.payments for update to authenticated
using(public.current_role()='financial') with check(public.current_role()='financial');

create policy "expenses finance admin" on public.expenses for select to authenticated using(public.is_finance_or_admin());
create policy "finance insert expenses" on public.expenses for insert to authenticated with check(public.current_role()='financial' and recorded_by=auth.uid());
create policy "finance update expenses" on public.expenses for update to authenticated using(public.current_role()='financial') with check(public.current_role()='financial');

create policy "fee assessments read scoped" on public.fee_assessments for select to authenticated
using(public.is_admin() or public.is_finance_or_admin() or exists(select 1 from public.students s where s.id=student_id and s.profile_id=auth.uid()));
create policy "finance manage fees" on public.fee_assessments for all to authenticated using(public.current_role()='financial') with check(public.current_role()='financial');

create policy "announcements read" on public.announcements for select to authenticated using(true);
create policy "admin affairs announcements" on public.announcements for insert to authenticated
with check(public.current_role() in ('admin','student_affairs') and created_by=auth.uid());
create policy "audit admin only" on public.audit_logs for select to authenticated using(public.is_admin());

-- Student yearly progression: only Admin may apply. Uses published final average rows in exam_results.
create or replace function public.promote_students(target_academic_year integer, dry_run boolean default true)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r record; moved int:=0; repeated int:=0; graduated int:=0; next_class text;
begin
 if not public.is_admin() then raise exception 'Only Admin can run student promotion'; end if;
 for r in
   select s.id,s.class_name,coalesce(er.score,0) as final_average
   from public.students s
   left join lateral (
     select avg(score) as score from public.exam_results e
     where e.student_id=s.id and e.exam_stage='final_average'
   ) er on true
   where s.status='active'
 loop
   if r.final_average>=50 then
     if r.class_name='F4' then
       if not dry_run then update public.students set status='graduated' where id=r.id; end if;
       graduated:=graduated+1;
     else
       next_class:=case r.class_name when 'F1' then 'F2' when 'F2' then 'F3' when 'F3' then 'F4' end;
       if not dry_run then update public.students set class_name=next_class where id=r.id; end if;
       moved:=moved+1;
     end if;
   else repeated:=repeated+1;
   end if;
 end loop;
 if not dry_run then
   insert into public.academic_years(year,active) values(target_academic_year,true)
   on conflict(year) do update set active=true;
   update public.academic_years set active=false where year<>target_academic_year;
 end if;
 return jsonb_build_object('year',target_academic_year,'promoted',moved,'repeated',repeated,'graduated',graduated,'dry_run',dry_run);
end $$;

-- Publish one stage; checks that each active student in class has at least one matching mark.
create or replace function public.publish_exam_stage(p_class_name text,p_stage text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare missing_count int; admin_id uuid:=auth.uid();
begin
 if not public.is_admin() then raise exception 'Only Admin can publish results'; end if;
 if p_stage not in ('first_monthly','midterm_exam','second_monthly','final_exam') then
   raise exception 'Invalid examination stage';
 end if;

 select count(*) into missing_count
 from public.students s
 where s.class_name=p_class_name and s.status='active'
 and (select count(distinct m.subject_name) from public.mark_entries m
      where m.student_id=s.id and m.exam_stage=p_stage) < 11;
 if missing_count>0 then
   raise exception 'Cannot publish: % students are missing marks in one or more subjects',missing_count;
 end if;

 if p_stage='first_monthly' or p_stage='second_monthly' then
   insert into public.exam_results(student_id,exam_stage,subject_name,score,published_at)
   select m.student_id,p_stage,m.subject_name,m.score,now()
   from public.mark_entries m join public.students s on s.id=m.student_id
   where s.class_name=p_class_name and m.exam_stage=p_stage
   on conflict(student_id,exam_stage,subject_name) do update set score=excluded.score,published_at=now();
 elsif p_stage='midterm_exam' then
   insert into public.exam_results(student_id,exam_stage,subject_name,score,published_at)
   select m.student_id,'midterm_total',m.subject_name,(m.score + fm.score),now()
   from public.mark_entries m
   join public.mark_entries fm on fm.student_id=m.student_id and fm.subject_name=m.subject_name and fm.exam_stage='first_monthly'
   join public.students s on s.id=m.student_id
   where s.class_name=p_class_name and m.exam_stage='midterm_exam'
   on conflict(student_id,exam_stage,subject_name) do update set score=excluded.score,published_at=now();
 elsif p_stage='final_exam' then
   insert into public.exam_results(student_id,exam_stage,subject_name,score,published_at)
   select m.student_id,'final_total',m.subject_name,(m.score + sm.score),now()
   from public.mark_entries m
   join public.mark_entries sm on sm.student_id=m.student_id and sm.subject_name=m.subject_name and sm.exam_stage='second_monthly'
   join public.students s on s.id=m.student_id
   where s.class_name=p_class_name and m.exam_stage='final_exam'
   on conflict(student_id,exam_stage,subject_name) do update set score=excluded.score,published_at=now();

   insert into public.exam_results(student_id,exam_stage,subject_name,score,published_at)
   select mt.student_id,'final_average',mt.subject_name,((mt.score + ft.score)/2),now()
   from public.exam_results mt
   join public.exam_results ft on ft.student_id=mt.student_id and ft.subject_name=mt.subject_name and ft.exam_stage='final_total'
   join public.students s on s.id=mt.student_id
   where s.class_name=p_class_name and mt.exam_stage='midterm_total'
   on conflict(student_id,exam_stage,subject_name) do update set score=excluded.score,published_at=now();
 end if;

 insert into public.exam_publications(class_name,exam_stage,published,published_by)
 values(p_class_name,p_stage,true,admin_id)
 on conflict(class_name,exam_stage) do update set published=true,published_by=admin_id,created_at=now();
 return jsonb_build_object('class',p_class_name,'stage',p_stage,'published',true);
end $$;

grant execute on function public.next_student_login_id(integer) to service_role;
grant execute on function public.promote_students(integer,boolean) to authenticated;
grant execute on function public.publish_exam_stage(text,text) to authenticated;

-- IMPORTANT: create the first Admin Auth user using Supabase Dashboard > Authentication > Users.
-- Then replace THE_AUTH_USER_UUID below and run the INSERT/UPSERT once:
-- insert into public.profiles(id,login_id,full_name,role,active)
-- values('THE_AUTH_USER_UUID','admin','School Administrator','admin',true);
