"""
Envío de correo del servidor (verificar el correo, recuperar la clave). Spec: docs/transversal/cuentas_y_datos.md §2.6.

Tres modos, según el entorno:
  · SMTP_HOST definido  → se envía de verdad (SMTP_PUERTO 465 = TLS directo; otro, p. ej. 587 = STARTTLS; SMTP_USUARIO y SMTP_CLAVE si
                          el servidor pide autenticación; remitente CORREO_DE, por defecto no-reply@oriontales.com).
  · AVATAR3D_CORREO=memoria → no se envía: se apunta en `ENVIADOS` (lo usan las pruebas, backend/probar.py).
  · ninguno de los dos → no se envía y el correo entero (con su enlace) se escribe en el registro del servidor: sirve para desarrollar.
    En producción hay que definir SMTP_HOST; si no, los enlaces de los jugadores acabarían en los registros.
`enviar` no lanza excepciones (un fallo del proveedor no debe romper el registro): devuelve True si salió o quedó anotado.
"""
import logging
import os
import smtplib
import ssl
from email.message import EmailMessage

log = logging.getLogger("avatar3d.correo")
ENVIADOS: list = []


def enviar(a: str, asunto: str, texto: str) -> bool:
    if os.environ.get("AVATAR3D_CORREO") == "memoria":
        ENVIADOS.append({"a": a, "asunto": asunto, "texto": texto})
        return True
    host = os.environ.get("SMTP_HOST")
    if not host:
        log.warning("CORREO sin enviar (no hay SMTP_HOST) · a: %s · asunto: %s\n%s", a, asunto, texto)
        return True
    msg = EmailMessage()
    msg["From"] = os.environ.get("CORREO_DE", "no-reply@oriontales.com")
    msg["To"] = a
    msg["Subject"] = asunto
    msg.set_content(texto)
    puerto = int(os.environ.get("SMTP_PUERTO", "465"))
    usuario, clave = os.environ.get("SMTP_USUARIO"), os.environ.get("SMTP_CLAVE")
    try:
        ctx = ssl.create_default_context()
        if puerto == 465:
            with smtplib.SMTP_SSL(host, puerto, timeout=20, context=ctx) as s:
                if usuario:
                    s.login(usuario, clave or "")
                s.send_message(msg)
        else:
            with smtplib.SMTP(host, puerto, timeout=20) as s:
                s.starttls(context=ctx)
                if usuario:
                    s.login(usuario, clave or "")
                s.send_message(msg)
        return True
    except Exception:                                   # el proveedor puede caerse: se anota y se sigue
        log.exception("No se pudo enviar el correo a %s", a)
        return False


def diagnosticar(a: str) -> list:
    """Comprobación paso a paso de la cuenta de correo del servidor, para el administrador (deploy/correo.ps1): configuración, conexión,
    autenticación y envío de una prueba a `a`. Devuelve las líneas del informe; la última empieza por «RESULTADO: OK» o «RESULTADO: FALLO».
    Nunca incluye la contraseña. A diferencia de `enviar`, sin SMTP_HOST no da nada por bueno: avisa de que los correos NO salen."""
    host = os.environ.get("SMTP_HOST")
    if not host:
        return ["configuración: SMTP_HOST no está definido (smtp.env vacío o el contenedor no lo ha leído): los correos solo se anotan en el registro y NO salen",
                "RESULTADO: FALLO"]
    puerto = int(os.environ.get("SMTP_PUERTO", "465"))
    usuario, clave = os.environ.get("SMTP_USUARIO"), os.environ.get("SMTP_CLAVE")
    de = os.environ.get("CORREO_DE", "no-reply@oriontales.com")
    informe = [f"configuración: servidor {host}:{puerto}, usuario {usuario or '(ninguno)'}, contraseña {'definida' if clave else 'NO definida'}, remitente {de}"]
    try:
        ctx = ssl.create_default_context()
        s = smtplib.SMTP_SSL(host, puerto, timeout=20, context=ctx) if puerto == 465 else smtplib.SMTP(host, puerto, timeout=20)
        with s:
            if puerto != 465:
                s.starttls(context=ctx)
            informe.append("conexión: ok (certificado del servidor válido)")
            if usuario:
                try:
                    s.login(usuario, clave or "")
                except smtplib.SMTPAuthenticationError as e:
                    informe.append(f"autenticación: FALLO ({e.smtp_code} {e.smtp_error.decode(errors='replace')[:120]}): usuario o contraseña incorrectos")
                    return informe + ["RESULTADO: FALLO"]
                informe.append("autenticación: ok (el buzón existe y la contraseña es correcta)")
            else:
                informe.append("autenticación: omitida (sin SMTP_USUARIO)")
            msg = EmailMessage()
            msg["From"], msg["To"], msg["Subject"] = de, a, "Prueba de correo - Avatar 3D"
            msg.set_content("Si lees esto, el servidor ya puede enviar correo.")
            rechazados = s.send_message(msg)
            if rechazados:
                informe.append(f"envío a {a}: FALLO, el servidor rechazó al destinatario: {rechazados}")
                return informe + ["RESULTADO: FALLO"]
            informe.append(f"envío a {a}: ok (el servidor lo aceptó; la entrega puede tardar un minuto)")
    except ssl.SSLError as e:
        return informe + [f"conexión: FALLO de certificado/TLS ({e})", "RESULTADO: FALLO"]
    except Exception as e:
        return informe + [f"FALLO: {type(e).__name__}: {e}", "RESULTADO: FALLO"]
    return informe + ["RESULTADO: OK"]
