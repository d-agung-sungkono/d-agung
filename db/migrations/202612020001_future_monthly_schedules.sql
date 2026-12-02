ALTER TABLE future_schedules
  ADD COLUMN month_day SMALLINT CHECK (month_day BETWEEN 1 AND 31);

ALTER TABLE future_schedules
  DROP CONSTRAINT future_schedules_recurrence_check,
  ADD CONSTRAINT future_schedules_recurrence_check
    CHECK (recurrence IN ('daily', 'weekdays', 'once', 'monthly')),
  ADD CONSTRAINT future_schedules_monthly_day_check
    CHECK (recurrence <> 'monthly' OR month_day IS NOT NULL);
