-- C5: qué versión de las condiciones y de la política de privacidad aceptó cada cuenta, y cuándo (nulo en las anteriores a esta migración).
ALTER TABLE cuentas ADD COLUMN IF NOT EXISTS condiciones_version TEXT;
ALTER TABLE cuentas ADD COLUMN IF NOT EXISTS condiciones_en BIGINT;
