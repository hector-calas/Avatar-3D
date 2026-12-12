-- Cuentas, formas de entrar, sesiones, tokens de un solo uso (verificar correo, recuperar clave) y límites de ritmo.
-- Spec: docs/transversal/cuentas_y_datos.md §2.1 y §4.2

CREATE TABLE cuentas (
    id                BIGSERIAL PRIMARY KEY,
    codigo            TEXT    NOT NULL UNIQUE,                 -- J-XXXXXXXX: lo que ven los demás y el dueño de los objetos (en minúsculas)
    nombre            TEXT    NOT NULL,                        -- público
    correo            TEXT,                                    -- privado; nulo en las cuentas anteriores al correo
    correo_verificado BOOLEAN NOT NULL DEFAULT FALSE,
    creada            BIGINT  NOT NULL,
    estado            TEXT    NOT NULL DEFAULT 'activa'
);
CREATE UNIQUE INDEX cuentas_nombre ON cuentas (lower(nombre));
CREATE UNIQUE INDEX cuentas_correo ON cuentas (lower(correo)) WHERE correo IS NOT NULL;

-- contraseña (scrypt); una cuenta solo-Google puede no tener fila aquí
CREATE TABLE credenciales (
    cuenta BIGINT PRIMARY KEY REFERENCES cuentas (id) ON DELETE CASCADE,
    sal    BYTEA NOT NULL,
    clave  BYTEA NOT NULL
);

-- entrar con un tercero (Google): `sub` es su identificador estable (el correo puede cambiar)
CREATE TABLE identidades (
    cuenta    BIGINT NOT NULL REFERENCES cuentas (id) ON DELETE CASCADE,
    proveedor TEXT   NOT NULL,
    sub       TEXT   NOT NULL,
    correo    TEXT,
    PRIMARY KEY (proveedor, sub)
);
CREATE INDEX identidades_cuenta ON identidades (cuenta);

CREATE TABLE sesiones (
    token_hash TEXT PRIMARY KEY,                               -- SHA-256 del token de la cookie
    cuenta     BIGINT NOT NULL REFERENCES cuentas (id) ON DELETE CASCADE,
    expira     BIGINT NOT NULL
);
CREATE INDEX sesiones_cuenta ON sesiones (cuenta);
CREATE INDEX sesiones_expira ON sesiones (expira);

CREATE TABLE tokens (
    hash   TEXT PRIMARY KEY,                                   -- SHA-256 del token enviado por correo
    cuenta BIGINT NOT NULL REFERENCES cuentas (id) ON DELETE CASCADE,
    tipo   TEXT   NOT NULL,                                    -- 'verificar' | 'recuperar'
    expira BIGINT NOT NULL,
    usado  BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX tokens_cuenta ON tokens (cuenta, tipo);

-- intentos recientes por clave («ent:<nombre>», «reg:<ip>»…): el límite de ritmo sobrevive a reiniciar y vale con varios procesos
CREATE TABLE ritmo (
    clave TEXT             NOT NULL,
    marca DOUBLE PRECISION NOT NULL
);
CREATE INDEX ritmo_clave ON ritmo (clave, marca);
