-- Mercado: modelos (diseños con código), sus dependencias y los ejemplares impresos con número de serie.
-- Spec: docs/transversal/mercado.md §6. El servidor decide propietario y serie; el cliente nunca los manda.

ALTER TABLE cuentas ADD COLUMN papel TEXT NOT NULL DEFAULT 'jugador';       -- 'jugador' | 'admin' (se concede por consola, nunca desde la interfaz)

CREATE TABLE modelos (
    id          TEXT PRIMARY KEY,                                    -- código de diseño: PIE-8F3K2A
    tipo        TEXT NOT NULL,                                       -- avatar | outfit | piece | scene
    version     INTEGER NOT NULL DEFAULT 1,
    nombre      TEXT NOT NULL,
    descripcion TEXT NOT NULL DEFAULT '',
    etiquetas   TEXT[] NOT NULL DEFAULT '{}',
    autor       TEXT NOT NULL,                                       -- código de cuenta en minúsculas, o 'sistema'
    datos       JSONB NOT NULL,                                      -- el contenido validado (el .json de siempre)
    miniatura   TEXT,                                                -- huella SHA-256 en `blobs`
    edicion     INTEGER,                                             -- NULL = ilimitada; N = tirada limitada
    impresos    INTEGER NOT NULL DEFAULT 0,                          -- ejemplares numerados ya impresos (los del admin no cuentan)
    composable  BOOLEAN NOT NULL DEFAULT TRUE,                       -- puede nombrarse como dependencia de composiciones de otros
    precio      INTEGER NOT NULL DEFAULT 0,                          -- tokens; 0 hasta M4
    estado      TEXT NOT NULL DEFAULT 'publicado',                   -- borrador | publicado | retirado
    publicado   BIGINT NOT NULL,
    CHECK (edicion IS NULL OR edicion > 0)
);
CREATE INDEX modelos_catalogo ON modelos (tipo, estado, nombre);

-- dependencias ya resueltas y planas (transitivas): qué modelos hay que tener para abrir esta composición
CREATE TABLE modelo_requiere (
    modelo   TEXT NOT NULL REFERENCES modelos (id) ON DELETE CASCADE,
    requiere TEXT NOT NULL REFERENCES modelos (id),
    veces    INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (modelo, requiere)
);

CREATE TABLE ejemplares (
    serie       BIGSERIAL PRIMARY KEY,                               -- número de serie global
    uid         TEXT NOT NULL UNIQUE,
    modelo      TEXT NOT NULL REFERENCES modelos (id),
    propietario TEXT NOT NULL,                                       -- código de cuenta en minúsculas
    edicion_n   INTEGER,                                             -- k de «k/N» en las tiradas limitadas
    impreso     BIGINT NOT NULL,
    origen      TEXT NOT NULL                                        -- obtenido | paquete | traspaso | admin
);
CREATE INDEX ejemplares_propietario ON ejemplares (propietario, modelo);
-- un jugador no repite modelo salvo que lo reciba por traspaso (se necesita para poder revender)
CREATE UNIQUE INDEX ejemplares_uno_por_modelo ON ejemplares (modelo, propietario) WHERE origen <> 'traspaso';

CREATE TABLE traspasos (
    id     BIGSERIAL PRIMARY KEY,
    serie  BIGINT NOT NULL REFERENCES ejemplares (serie),
    de     TEXT NOT NULL,
    a      TEXT NOT NULL,
    t      BIGINT NOT NULL,
    motivo TEXT NOT NULL                                              -- traspaso | regalo | compra
);
CREATE INDEX traspasos_serie ON traspasos (serie);
