-- Objetos de los jugadores (hoy: las islas del arsenal). Spec: docs/transversal/cuentas_y_datos.md §4.
-- `creador` y `propietario` son el código de la cuenta en minúsculas (o «local» en el modo administrador); los fija el servidor.
-- `propietario` solo cambia con una transacción del servidor (mercado, N3). El cliente nunca los manda.

CREATE TABLE objetos (
    uid         TEXT   PRIMARY KEY,
    tipo        TEXT   NOT NULL,                               -- 'island'
    creador     TEXT   NOT NULL,
    propietario TEXT   NOT NULL,
    datos       JSONB  NOT NULL,                               -- el objeto validado sin uid, tipo, creador ni propietario
    orden       INTEGER NOT NULL DEFAULT 0,                    -- posición en la lista del dueño
    creado      BIGINT NOT NULL
);
CREATE INDEX objetos_propietario ON objetos (propietario, orden);
CREATE INDEX objetos_creador ON objetos (creador);
