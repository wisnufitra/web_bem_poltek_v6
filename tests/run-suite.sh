#!/bin/bash
# Putaran uji penuh: emulator Auth 9199 + Firestore 8090, build_e2e2. Hanya memakai proses milik sendiri.
ROOT_DIR="c:/Users/ThinkPad/OneDrive/Documents/Website/bem-poltek"
SP="C:/Users/ThinkPad/AppData/Local/Temp/claude/s/220049827785/scratchpad"
cd "$ROOT_DIR/tests/e2e"
OUT="$SP/suite"; mkdir -p "$OUT"; : > "$OUT/_status.txt"
reset() {
  curl -s -X DELETE "http://127.0.0.1:9199/emulator/v1/projects/bem-poltek/accounts" >/dev/null
  curl -s -X DELETE "http://127.0.0.1:8090/emulator/v1/projects/bem-poltek/databases/(default)/documents" >/dev/null
}
tmpcopy() { sed 's/9099/9199/g' "$1.js" > "$1.tmp.js"; }
for f in seed seed-organisasi registrasi profil-organisasi; do tmpcopy $f; done
seed() { reset; node seed.tmp.js > "$OUT/_seed.log" 2>&1 || { echo "SEED GAGAL" >> "$OUT/_status.txt"; cat "$OUT/_seed.log" >> "$OUT/_status.txt"; }; }
run() { # nama berkas [prasyarat-seed-organisasi]
  local name="$1" file="$2" extra="$3"
  seed
  [ -n "$extra" ] && node seed-organisasi.tmp.js > "$OUT/_seedorg.log" 2>&1
  timeout 900 node "$file" > "$OUT/$name.log" 2>&1; local rc=$?
  echo "$name rc=$rc :: $(grep -E '[0-9]+ ok|lulus|passed' "$OUT/$name.log" | tail -1)" >> "$OUT/_status.txt"
}
run flow flow.js
run stability stability.js
run tahap5 tahap5.js
run tahap6 tahap6.js
run tahap7 tahap7.js
run publikasi publikasi.js
run berkas berkas.js
run pengumuman pengumuman.js
run pengaturan pengaturan-kunci.js
run bahasa bahasa.js
run bahasa-auth bahasa-auth.js
run bahasa-panel bahasa-panel.js
run carapilih cara-memilih.js
run direktori direktori.js org
run profil-organisasi profil-organisasi.tmp.js org
run registrasi registrasi.tmp.js
echo "FASE-A SELESAI" >> "$OUT/_status.txt"
rm -f seed.tmp.js seed-organisasi.tmp.js registrasi.tmp.js profil-organisasi.tmp.js
