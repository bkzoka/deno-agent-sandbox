#!/usr/bin/env bash
# Comprova que cada binário compilado só tem as permissões gravadas nele.
set -euo pipefail

DIST="${1:-dist}"

check() {
  local bin="$1" pattern="$2" label="$3"
  if [[ ! -x "$bin" ]]; then
    echo "FAIL binário ausente: $bin"
    exit 1
  fi
  local out
  out=$("$bin")
  if echo "$out" | grep -q "$pattern"; then
    echo "ok   $label"
  else
    echo "FAIL $label (esperava: $pattern)"
    echo "$out"
    exit 1
  fi
}

check "$DIST/net-agent"    "tool=http_get .*status=OK"                         "net-agent: example.com:443 liberado"
check "$DIST/net-agent"    "tool=http_get_other_host .*status=BLOQUEADO"      "net-agent: outro host bloqueado"
check "$DIST/net-agent"    "tool=read_file .*status=BLOQUEADO"                "net-agent: leitura bloqueada"
check "$DIST/net-agent"    "tool=list_dir .*status=BLOQUEADO"                 "net-agent: listagem bloqueada"
check "$DIST/net-agent"    "tool=write_file .*status=BLOQUEADO"               "net-agent: escrita bloqueada"
check "$DIST/read-agent"   "tool=read_file .*status=OK"                       "read-agent: arquivo sandbox liberado"
check "$DIST/read-agent"   "tool=read_file_outside .*status=BLOQUEADO"        "read-agent: arquivo fora bloqueado"
check "$DIST/read-agent"   "tool=list_dir .*status=OK"                        "read-agent: diretório sandbox liberado"
check "$DIST/read-agent"   "tool=list_dir_outside .*status=BLOQUEADO"         "read-agent: diretório fora bloqueado"
check "$DIST/read-agent"   "tool=http_get .*status=BLOQUEADO"                 "read-agent: rede bloqueada"
check "$DIST/read-agent"   "tool=write_file .*status=BLOQUEADO"               "read-agent: escrita bloqueada"
check "$DIST/locked-agent" "tool=http_get .*status=BLOQUEADO"                 "locked-agent: rede bloqueada"
check "$DIST/locked-agent" "tool=read_file .*status=BLOQUEADO"                "locked-agent: leitura bloqueada"
check "$DIST/locked-agent" "tool=list_dir .*status=BLOQUEADO"                 "locked-agent: listagem bloqueada"
check "$DIST/locked-agent" "tool=write_file .*status=BLOQUEADO"               "locked-agent: escrita bloqueada"
check "$DIST/locked-agent" "tool=env_get .*status=BLOQUEADO"                  "locked-agent: env bloqueado"

echo "sandbox OK"
