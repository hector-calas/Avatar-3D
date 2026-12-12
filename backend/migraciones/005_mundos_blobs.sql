-- C4: mundos guardados en la cuenta y archivos pequeños (miniaturas). Spec: docs/transversal/cuentas_y_datos.md §4.
-- A diferencia de `objetos` (propietario en texto, por el modo administrador sin cuenta), estas tablas son nuevas y llevan clave foránea
-- a la cuenta con borrado en cascada: borrar la cuenta (el jugador o el administrador) se lleva sus mundos y archivos.

CREATE TABLE mundos (
    id          BIGSERIAL PRIMARY KEY,
    cuenta      BIGINT  NOT NULL REFERENCES cuentas (id) ON DELETE CASCADE,
    nombre      TEXT    NOT NULL,
    datos       JSONB   NOT NULL,                              -- el archivo de escena (`type: 'scene'`) tal cual lo guarda la aplicación
    bytes       INTEGER NOT NULL,                              -- tamaño del JSON, para la cuota
    version     INTEGER NOT NULL DEFAULT 1,                    -- control optimista: guardar exige la versión que se leyó
    miniatura   TEXT,                                          -- huella de un archivo de `blobs` de la misma cuenta
    creado      BIGINT  NOT NULL,
    actualizado BIGINT  NOT NULL
);
CREATE UNIQUE INDEX mundos_nombre ON mundos (cuenta, lower(nombre));

-- imágenes pequeñas (PNG, JPEG o WebP) por huella SHA-256 del contenido; en la base y no en disco: se copian, se restauran y se borran con la cuenta
CREATE TABLE blobs (
    cuenta BIGINT NOT NULL REFERENCES cuentas (id) ON DELETE CASCADE,
    huella TEXT   NOT NULL,
    tipo   TEXT   NOT NULL,
    datos  BYTEA  NOT NULL,
    creado BIGINT NOT NULL,
    PRIMARY KEY (cuenta, huella)
);
