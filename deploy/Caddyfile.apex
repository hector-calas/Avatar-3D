# Como Caddyfile, pero para un dominio principal (p. ej. oriontales.com): www redirige al dominio sin www.
# Hace falta que www también apunte (registro A) a la IP del servidor para que Caddy pueda pedir su certificado.
{$DOMINIO} {
  encode zstd gzip
  header Strict-Transport-Security "max-age=31536000"
  reverse_proxy avatar3d:80
}
www.{$DOMINIO} {
  redir https://{$DOMINIO}{uri} permanent
}
