FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
 && useradd -r -u 1000 avatar && mkdir /datos && chown avatar /datos
COPY servidor.py bd.py correo.py micuenta.py mundos.py mercado.py catalogo.py ./
COPY migraciones ./migraciones
COPY catalogo ./catalogo
COPY VERSION* ./
USER avatar
ENV AVATAR3D_DATOS=/datos
EXPOSE 8000
CMD ["uvicorn", "servidor:app", "--host", "0.0.0.0", "--port", "8000"]
