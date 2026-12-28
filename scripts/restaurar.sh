#!/usr/bin/env bash
# Sustituye los datos actuales por los de una copia. Antes guarda otra copia de lo que hay.
# Uso: ./scripts/restaurar.sh copias/sansilvestre-AAAAMMDD-HHMMSS.dump
set -euo pipefail

if [ $# -ne 1 ] || [ ! -f "$1" ]; then
  echo "Uso: $0 <fichero de copia>" >&2
  exit 1
fi
copia="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
cd "$(dirname "$0")/.."

en_bd() { docker compose exec -T db "$@"; }

if ! en_bd pg_restore --list <"$copia" >/dev/null; then
  echo "Ese fichero no es una copia válida. No se ha cambiado nada." >&2
  exit 1
fi

echo "Se sustituirán TODOS los datos actuales por los de $(basename "$copia")."
read -r -p "Escribe «restaurar» para seguir: " respuesta
if [ "$respuesta" != restaurar ]; then
  echo "No se ha cambiado nada."
  exit 1
fi

# Se restaura aparte y solo se cambia una por otra si ha ido bien.
en_bd dropdb -U sansilvestre --if-exists sansilvestre_nueva
en_bd createdb -U sansilvestre sansilvestre_nueva
en_bd pg_restore -U sansilvestre --exit-on-error -d sansilvestre_nueva <"$copia"

trap 'docker compose start app >/dev/null' EXIT
docker compose stop app
previa="$(./scripts/copia.sh)"
en_bd psql -U sansilvestre -d postgres -v ON_ERROR_STOP=1 --quiet --single-transaction \
  -c 'alter database sansilvestre rename to sansilvestre_anterior' \
  -c 'alter database sansilvestre_nueva rename to sansilvestre'
en_bd dropdb -U sansilvestre sansilvestre_anterior

echo "Copia restaurada. Lo que había antes está en $previa"
