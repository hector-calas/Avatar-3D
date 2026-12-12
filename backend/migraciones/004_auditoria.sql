-- Registro de las acciones de la aplicación de administración local (admin/). Spec: docs/transversal/administracion.md §2 (AD3).
-- La escribe la propia aplicación de administración, en la misma transacción que el cambio; el servidor público no la usa.

CREATE TABLE IF NOT EXISTS auditoria (
    id      BIGSERIAL PRIMARY KEY,
    t       BIGINT NOT NULL,
    actor   TEXT   NOT NULL,                                   -- usuario del PC desde el que se administró
    accion  TEXT   NOT NULL,                                   -- suspender, reactivar, cerrar-sesiones, confirmar-correo, borrar, borrar-objeto
    codigo  TEXT,                                              -- J-XXXXXXXX de la cuenta afectada
    nombre  TEXT,
    detalle TEXT
);
CREATE INDEX IF NOT EXISTS auditoria_t ON auditoria (t DESC);
