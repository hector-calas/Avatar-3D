"""Arranque de la aplicación de administración local: `python -m admin` (o admin\\iniciar.bat). Spec: docs/transversal/administracion.md."""
import secrets
import socket
import sys
import webbrowser

import uvicorn

from . import conexion, servidor


def main() -> int:
    try:
        print("Administración Avatar 3D · " + conexion.abrir())
    except conexion.ErrorConexion as e:
        print("ERROR:", e)
        return 1
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        servidor.PUERTO = s.getsockname()[1]
    servidor.TOKEN = secrets.token_urlsafe(24)
    url = f"http://127.0.0.1:{servidor.PUERTO}/?t={servidor.TOKEN}"
    print(f"\nAbre este enlace (solo funciona en este equipo y en esta ejecución):\n  {url}\n\nCtrl+C para cerrar.")
    webbrowser.open(url)
    try:
        uvicorn.run(servidor.app, host="127.0.0.1", port=servidor.PUERTO, log_level="warning")
    finally:
        conexion.cerrar()
    return 0


if __name__ == "__main__":
    sys.exit(main())
