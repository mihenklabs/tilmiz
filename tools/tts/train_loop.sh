#!/usr/bin/env bash
# Eğitimi çökme olursa (ör. başka bir program GPU belleğini alınca "CUDA out of memory") son kayıttan yeniden başlatır.
# Kullanım (PowerShell'den, arka planda):
#   Start-Process "C:\Program Files\Git\bin\bash.exe" -ArgumentList '-lc','"cd /d/ElifBe && bash tools/tts/train_loop.sh"' -WindowStyle Hidden
# Durdurmak: python süreçlerini ve bu betiği kapat (ya da D:/tts-egitim/STOP dosyası oluştur).
ROOT=${ROOT:-/d/tts-egitim}
LOG="$ROOT/train.log"
for i in $(seq 1 30); do
  [ -f "$ROOT/STOP" ] && { echo "STOP dosyası var, çıkılıyor" >> "$ROOT/loop.log"; exit 0; }
  echo "$(date '+%d.%m %H:%M') deneme $i başladı" >> "$ROOT/loop.log"
  SEED=$((RANDOM + i)) RESUME=1 bash tools/tts/train.sh > "$LOG" 2>&1 && { echo "$(date '+%d.%m %H:%M') bitti" >> "$ROOT/loop.log"; exit 0; }
  echo "$(date '+%d.%m %H:%M') çöktü: $(tr '\r' '\n' < "$LOG" | grep -a 'Error' | tail -1 | cut -c1-120)" >> "$ROOT/loop.log"
  sleep 60
done
