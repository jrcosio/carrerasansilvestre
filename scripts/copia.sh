#!/usr/bin/env bash
# Guarda una copia completa de la base de datos en copias/. Se puede ejecutar durante la carrera.
set -euo pipefail
cd "$(dirname "$0")/.."

umask 077
mkdir -p copias
destino="copias/sansilvestre-$(date +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$destino.parcial"' EXIT

docker compose exec -T db pg_dump -U sansilvestre -Fc sansilvestre >"$destino.parcial"
# Una copia que no se puede leer no es una copia: se comprueba antes de darla por buena.
docker compose exec -T db pg_restore --list <"$destino.parcial" >/dev/null
mv "$destino.parcial" "$destino"
echo "$destino"
