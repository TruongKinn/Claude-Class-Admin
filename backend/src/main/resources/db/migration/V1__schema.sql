create table tenants (
  id uuid primary key,
  name varchar(120) not null,
  plan varchar(10) not null default 'FREE' check (plan in ('FREE','PRO')),
  pro_until timestamptz,
  trial_used boolean not null default false,
  active boolean not null default true,
  price_per_session bigint not null default 150000 check (price_per_session > 0),
  created_at timestamptz not null default now()
);
create table users (
  id uuid primary key,
  tenant_id uuid references tenants(id),          -- null với quản trị nền tảng
  username varchar(60) not null unique,
  password_hash varchar(100) not null,
  full_name varchar(120) not null,
  role varchar(10) not null check (role in ('OWNER','TEACHER','PARENT','STUDENT','ADMIN')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((role = 'ADMIN') = (tenant_id is null))
);
create table refresh_tokens (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  family_id uuid not null,
  token_hash varchar(64) not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create table staff (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  user_id uuid references users(id),
  name varchar(120) not null,
  job varchar(120) not null default '',
  level varchar(120) not null default '',
  major varchar(120) not null default '',
  unit varchar(200) not null default ''
);
create table classes (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  name varchar(120) not null,
  days varchar(40) not null,                      -- 'T2,T4,T6'
  start_time varchar(5) not null,                 -- 'HH:mm'
  teacher_id uuid references staff(id) on delete set null
);
create table students (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  class_id uuid not null references classes(id),
  user_id uuid references users(id),              -- tài khoản học sinh
  parent_user_id uuid references users(id),       -- tài khoản phụ huynh
  name varchar(120) not null,
  note varchar(1000) not null default '',
  discount boolean not null default false,
  removed_at timestamptz,
  version bigint not null default 0
);
create table attendance (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  student_id uuid not null references students(id),
  class_id uuid not null references classes(id),
  day date not null,
  present boolean not null,
  unique (student_id, day)
);
-- Buổi học của học sinh ngoài bảng điểm danh (số dư đầu kỳ khi chuyển dữ liệu).
create table session_adjustments (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  student_id uuid not null references students(id),
  month varchar(7) not null,                      -- 'yyyy-MM'
  sessions int not null,
  absent int not null default 0
);
create table receipts (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  student_id uuid not null references students(id),
  month varchar(7) not null,
  sessions int not null check (sessions > 0),
  amount bigint not null check (amount >= 0),
  method varchar(10) not null check (method in ('CASH','TRANSFER','GATEWAY')),
  payment_order_id uuid,
  created_by uuid,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
-- Phụ huynh báo đã chuyển khoản, chờ chủ lớp xác nhận.
create table payment_reports (
  student_id uuid not null references students(id),
  month varchar(7) not null,
  tenant_id uuid not null references tenants(id),
  sessions int not null,
  created_at timestamptz not null default now(),
  primary key (student_id, month)
);
create table payment_orders (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  kind varchar(10) not null check (kind in ('TUITION','PLAN')),
  student_id uuid references students(id),
  month varchar(7),
  sessions int,
  amount bigint not null check (amount > 0),
  status varchar(10) not null default 'PENDING' check (status in ('PENDING','PAID','FAILED','EXPIRED')),
  provider varchar(20) not null,
  provider_ref varchar(100),
  idempotency_key varchar(80) not null,
  created_by uuid not null references users(id),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  expires_at timestamptz not null,
  version bigint not null default 0,
  unique (created_by, idempotency_key),
  unique (provider, provider_ref)
);
create table homeworks (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  class_id uuid not null references classes(id),
  title varchar(200) not null,
  due date not null
);
create table submissions (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  homework_id uuid not null references homeworks(id) on delete cascade,
  student_id uuid not null references students(id),
  answer varchar(4000) not null,
  score int check (score between 0 and 10),
  unique (homework_id, student_id)
);
create table leave_requests (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  student_id uuid not null references students(id),
  day date not null,
  reason varchar(500) not null,
  status varchar(10) not null default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED')),
  created_at timestamptz not null default now()
);
create table notices (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  student_id uuid references students(id),        -- null = cả trung tâm (hoặc cả lớp nếu có class_id)
  class_id uuid references classes(id),
  body varchar(1000) not null,
  event_id uuid unique,                           -- chống ghi trùng khi Kafka giao lại
  created_at timestamptz not null default now()
);
create table marks (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  student_id uuid not null references students(id),
  month varchar(7) not null,
  score int not null check (score between 0 and 10),
  unique (student_id, month)
);
create table questions (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  body varchar(2000) not null,
  level varchar(10) not null default 'MEDIUM' check (level in ('EASY','MEDIUM','HARD'))
);
create table exams (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  name varchar(200) not null,
  question_count int not null,
  open boolean not null default false
);
create table documents (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  name varchar(200) not null,
  shared boolean not null default false
);
create table leads (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  name varchar(120) not null,
  need varchar(200) not null,
  step int not null default 0 check (step between 0 and 3)
);
create table rooms (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  name varchar(60) not null,
  capacity int not null check (capacity > 0),
  unique (tenant_id, name)
);
create table slots (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  class_id uuid not null references classes(id),
  day varchar(3) not null,
  start_time varchar(5) not null,
  room varchar(60) not null,
  status varchar(10) not null default 'NORMAL' check (status in ('NORMAL','OFF','MAKEUP')),
  unique (tenant_id, day, start_time, room)
);
create table payroll (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  staff_id uuid not null references staff(id) on delete cascade,
  month varchar(7) not null,
  sessions int not null check (sessions >= 0),
  paid_at timestamptz,
  unique (staff_id, month)
);
create table expenses (
  id uuid primary key,
  tenant_id uuid not null references tenants(id),
  month varchar(7) not null,
  name varchar(200) not null,
  amount bigint not null check (amount > 0)
);
create table legal_profiles (
  tenant_id uuid primary key references tenants(id),
  registered boolean not null default false,
  address varchar(300) not null default '',
  phone varchar(30) not null default '',
  place varchar(300) not null default '',
  mode varchar(100) not null default 'Trực tiếp tại lớp',
  minutes int not null default 90 check (minutes > 0),
  published text not null default '',
  report03_sent boolean not null default false
);
create table outbox (
  id uuid primary key,
  topic varchar(80) not null,
  msg_key varchar(80) not null,
  payload text not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create table audit_log (
  id bigint generated always as identity primary key,
  tenant_id uuid,
  user_id uuid,
  action varchar(60) not null,
  target varchar(120) not null default '',
  ip varchar(60),
  at timestamptz not null default now()
);
create index on users (tenant_id);
create index on refresh_tokens (user_id);
create index on refresh_tokens (family_id);
create index on classes (tenant_id);
create index on students (tenant_id, class_id);
create index on students (parent_user_id);
create index on students (user_id);
create index on receipts (tenant_id, month);
create index on receipts (student_id, month);
create index on attendance (class_id, day);
create index on notices (tenant_id, created_at desc);
create index on payment_orders (tenant_id, created_at desc);
create index on outbox (created_at) where sent_at is null;
create unique index on students (user_id) where user_id is not null and removed_at is null;
