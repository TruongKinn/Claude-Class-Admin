-- Đăng nhập chuyển sang Keycloak: app không còn giữ mật khẩu và phiên.
drop table refresh_tokens;
alter table users drop column password_hash;
alter table users add column keycloak_id varchar(36) unique;
alter table users add column sync_status varchar(10) not null default 'PENDING' check (sync_status in ('PENDING','SYNCED','ERROR'));
alter table users add column synced_at timestamptz;
alter table users add column sync_error varchar(500);

create table sync_state (
  name varchar(40) primary key,
  value bigint not null
);

create table scheduled_job (
  name varchar(60) primary key,
  cron varchar(60) not null,
  enabled boolean not null,
  next_run_at timestamptz not null
);

create table job_run (
  id uuid primary key,
  job_name varchar(60) not null references scheduled_job(name),
  trigger_type varchar(10) not null check (trigger_type in ('SCHEDULE','MANUAL')),
  status varchar(10) not null check (status in ('QUEUED','RUNNING','SUCCEEDED','RETRY','DEAD')),
  attempt int not null default 1,
  created_at timestamptz not null default now(),
  not_before timestamptz not null default now(),
  queued_at timestamptz not null default now(),
  started_at timestamptz,
  heartbeat_at timestamptz,
  finished_at timestamptz,
  message varchar(500)
);
-- Mỗi job chỉ có một lượt đang chờ hoặc đang chạy.
create unique index job_run_active on job_run(job_name) where status in ('QUEUED','RUNNING','RETRY');
create index job_run_recent on job_run(job_name, created_at desc);
