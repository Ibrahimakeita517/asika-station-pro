UPDATE "subscription_plans"
SET "max_users" = CASE upper(trim("name"))
  WHEN 'BASIC' THEN 9
  WHEN 'STANDARD' THEN 25
  WHEN 'PREMIUM' THEN 80
  ELSE "max_users"
END
WHERE upper(trim("name")) IN ('BASIC', 'STANDARD', 'PREMIUM'); --