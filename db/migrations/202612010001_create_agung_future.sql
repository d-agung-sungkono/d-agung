CREATE TABLE future_life_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  key TEXT NOT NULL CHECK (key IN ('career', 'business_wealth', 'knowledge_growth', 'personal_brand', 'health_fitness', 'personal_life')),
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, key)
);

CREATE TABLE future_streams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  life_domain_id UUID NOT NULL REFERENCES future_life_domains(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, life_domain_id, name)
);
CREATE INDEX future_streams_domain_idx ON future_streams(user_id, life_domain_id);

CREATE TABLE future_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  stream_id UUID NOT NULL REFERENCES future_streams(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  objective TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'archived')),
  started_on DATE,
  completed_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX future_projects_stream_idx ON future_projects(user_id, stream_id);

CREATE TABLE future_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES future_projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed')),
  target_on DATE,
  completed_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX future_milestones_project_idx ON future_milestones(user_id, project_id);

CREATE TABLE future_trackable_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  stream_id UUID NOT NULL REFERENCES future_streams(id) ON DELETE RESTRICT,
  type TEXT NOT NULL DEFAULT 'other' CHECK (type IN ('book', 'journal_paper', 'other')),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'archived')),
  total_pages INTEGER CHECK (total_pages IS NULL OR total_pages > 0),
  current_page INTEGER NOT NULL DEFAULT 0 CHECK (current_page >= 0),
  progress_percent NUMERIC(5,2) CHECK (progress_percent BETWEEN 0 AND 100),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (total_pages IS NULL OR current_page <= total_pages)
);
CREATE INDEX future_items_stream_idx ON future_trackable_items(user_id, stream_id);

CREATE TABLE future_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  stream_id UUID NOT NULL REFERENCES future_streams(id) ON DELETE RESTRICT,
  project_id UUID REFERENCES future_projects(id) ON DELETE SET NULL,
  milestone_id UUID REFERENCES future_milestones(id) ON DELETE SET NULL,
  trackable_item_id UUID REFERENCES future_trackable_items(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  measurement_kind TEXT NOT NULL DEFAULT 'checklist' CHECK (measurement_kind IN ('checklist', 'duration', 'pages', 'quantity', 'distance', 'percentage')),
  target_value NUMERIC(12,2) CHECK (target_value IS NULL OR target_value > 0),
  target_unit TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX future_activities_stream_idx ON future_activities(user_id, stream_id);

CREATE TABLE future_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES future_activities(id) ON DELETE CASCADE,
  series_id UUID NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  recurrence TEXT NOT NULL CHECK (recurrence IN ('daily', 'weekdays', 'once')),
  weekdays SMALLINT[] NOT NULL DEFAULT '{}',
  one_time_on DATE,
  local_time TIME,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  effective_from DATE NOT NULL,
  effective_until DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (effective_until IS NULL OR effective_until >= effective_from),
  CHECK ((recurrence = 'once' AND one_time_on IS NOT NULL) OR (recurrence <> 'once' AND one_time_on IS NULL)),
  CHECK (recurrence <> 'weekdays' OR array_length(weekdays, 1) > 0),
  UNIQUE (series_id, version)
);
CREATE INDEX future_schedules_activity_idx ON future_schedules(user_id, activity_id, effective_from, effective_until);

CREATE TABLE future_schedule_exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  series_id UUID NOT NULL,
  occurrence_on DATE NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('skip', 'reschedule')),
  replacement_on DATE,
  replacement_time TIME,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, series_id, occurrence_on),
  CHECK (action <> 'reschedule' OR replacement_on IS NOT NULL)
);

CREATE TABLE future_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES os_users(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES future_activities(id) ON DELETE RESTRICT,
  stream_id UUID NOT NULL REFERENCES future_streams(id) ON DELETE RESTRICT,
  life_domain_id UUID NOT NULL REFERENCES future_life_domains(id) ON DELETE RESTRICT,
  project_id UUID REFERENCES future_projects(id) ON DELETE SET NULL,
  milestone_id UUID REFERENCES future_milestones(id) ON DELETE SET NULL,
  trackable_item_id UUID REFERENCES future_trackable_items(id) ON DELETE SET NULL,
  schedule_id UUID REFERENCES future_schedules(id) ON DELETE SET NULL,
  scheduled_on DATE,
  scheduled_time TIME,
  occurred_at TIMESTAMPTZ NOT NULL,
  local_date DATE NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT true,
  measurement_kind TEXT NOT NULL CHECK (measurement_kind IN ('checklist', 'duration', 'pages', 'quantity', 'distance', 'percentage')),
  duration_minutes NUMERIC(10,2) CHECK (duration_minutes IS NULL OR duration_minutes >= 0),
  pages_read NUMERIC(10,2) CHECK (pages_read IS NULL OR pages_read >= 0),
  latest_page INTEGER CHECK (latest_page IS NULL OR latest_page >= 0),
  quantity NUMERIC(12,2) CHECK (quantity IS NULL OR quantity >= 0),
  distance_km NUMERIC(12,3) CHECK (distance_km IS NULL OR distance_km >= 0),
  percentage NUMERIC(5,2) CHECK (percentage IS NULL OR percentage BETWEEN 0 AND 100),
  notes TEXT,
  activity_name TEXT NOT NULL,
  stream_name TEXT NOT NULL,
  life_domain_name TEXT NOT NULL,
  project_name TEXT,
  milestone_name TEXT,
  trackable_item_title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX future_logs_stream_date_idx ON future_activity_logs(user_id, stream_id, local_date DESC);
CREATE INDEX future_logs_domain_date_idx ON future_activity_logs(user_id, life_domain_id, local_date DESC);
CREATE INDEX future_logs_activity_date_idx ON future_activity_logs(user_id, activity_id, local_date DESC);
CREATE INDEX future_logs_item_date_idx ON future_activity_logs(user_id, trackable_item_id, local_date DESC);
CREATE UNIQUE INDEX future_log_checklist_once_idx ON future_activity_logs(user_id, activity_id, schedule_id, scheduled_on)
  WHERE schedule_id IS NOT NULL AND measurement_kind = 'checklist';

INSERT INTO future_life_domains (user_id, key, name, sort_order)
SELECT u.id, d.key, d.name, d.sort_order
FROM os_users u
CROSS JOIN (VALUES
  ('career', 'Career', 1),
  ('business_wealth', 'Business & Wealth', 2),
  ('knowledge_growth', 'Knowledge & Growth', 3),
  ('personal_brand', 'Personal Brand', 4),
  ('health_fitness', 'Health & Fitness', 5),
  ('personal_life', 'Personal Life', 6)
) AS d(key, name, sort_order)
ON CONFLICT (user_id, key) DO NOTHING;
