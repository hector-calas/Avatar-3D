-- Cuándo se reservó el correo actual de la cuenta. Un correo sin confirmar se libera a la hora de esa fecha (spec: cuentas_y_datos.md §2.2):
-- así nadie puede bloquear el correo de otra persona registrándose con él. Pedir otro enlace NO alarga la reserva.
ALTER TABLE cuentas ADD COLUMN correo_desde BIGINT;
UPDATE cuentas SET correo_desde = creada WHERE correo IS NOT NULL;
