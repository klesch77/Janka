#!/usr/bin/env bash
# Настройка сервера «Янка» (Oracle Cloud, Ubuntu 24.04 ARM). Запускается задачей GitHub
# .github/workflows/server.yml при каждом изменении папки server/. Можно запускать повторно.
# Перезапуск: 03.12.2026 — повтор действий автора с репетиции на живой базе.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
echo "== $(date -u) · $(hostname) · $(uname -m)"

# 1. Пакеты: база Postgres, веб-сервер Caddy (сам получает HTTPS-сертификаты), автообновления безопасности
sudo apt-get update -q
sudo apt-get install -y -q postgresql postgresql-contrib caddy unattended-upgrades netfilter-persistent iptables-persistent python3-venv python3-pip curl jq age nodejs
sudo dpkg-reconfigure -f noninteractive unattended-upgrades || true

# 2. Брандмауэр Ubuntu в образах Oracle пропускает только SSH — открываем 80 и 443 (один раз)
for p in 80 443; do
  if ! sudo iptables -C INPUT -p tcp --dport $p -m state --state NEW -j ACCEPT 2>/dev/null; then
    sudo iptables -I INPUT 5 -p tcp --dport $p -m state --state NEW -j ACCEPT
  fi
done
sudo netfilter-persistent save

# 3. База: пользователь и база janka; пароль — в /etc/janka/db.env (только root)
sudo mkdir -p /etc/janka /srv/janka/www
if [ ! -f /etc/janka/db.env ]; then
  PW=$(openssl rand -hex 24)
  echo "DATABASE_URL=postgresql://janka:${PW}@127.0.0.1:5432/janka" | sudo tee /etc/janka/db.env >/dev/null
  sudo chmod 600 /etc/janka/db.env
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE ROLE janka LOGIN PASSWORD '${PW}';"
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE janka OWNER janka ENCODING 'UTF8' TEMPLATE template0;"
fi
sudo -u postgres psql -d janka -c "CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE EXTENSION IF NOT EXISTS unaccent;" >/dev/null
# Смена пароля базы (флаг server/PAROL с любым словом; одно слово — одна смена). Пароль нигде не печатается;
# zapis.env пересобирается ниже из db.env, службы перезапускаются ниже. 04.12.2026 — после утечки части пароля в журнал задачи.
if [ -f "$(dirname "$0")/PAROL" ] && [ ! -f "/etc/janka/parol-$(cat "$(dirname "$0")/PAROL").done" ]; then
  PW=$(openssl rand -hex 24)
  sudo -u postgres psql -q -v ON_ERROR_STOP=1 -c "ALTER ROLE janka PASSWORD '${PW}';" >/dev/null 2>&1 && \
  echo "DATABASE_URL=postgresql://janka:${PW}@127.0.0.1:5432/janka" | sudo tee /etc/janka/db.env.new >/dev/null && \
  sudo chown root:ubuntu /etc/janka/db.env.new && sudo chmod 640 /etc/janka/db.env.new && sudo mv /etc/janka/db.env.new /etc/janka/db.env && \
  sudo touch "/etc/janka/parol-$(cat "$(dirname "$0")/PAROL").done" && echo "== пароль базы сменён" || echo "!! пароль базы НЕ сменён"
  unset PW
fi

# 4. Пробная страница — проверить доступ из России и Беларуси.
#    probe.bin (512 КБ) ловит «заморозку TCP»: при ней страница открывается, а большой файл обрывается после ~16 КБ.
sudo cp "$(dirname "$0")/www/index.html" /srv/janka/www/index.html
[ -f /srv/janka/www/probe.bin ] || sudo head -c 524288 /dev/urandom | sudo tee /srv/janka/www/probe.bin >/dev/null
sudo cp "$(dirname "$0")/Caddyfile" /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy

# 5. Ночная копия Google-таблиц (02:30 UTC) + первый запуск сразу
sudo mkdir -p /opt/janka /srv/janka/backup && sudo chown -R ubuntu:ubuntu /srv/janka/backup
sudo rm -rf /opt/janka/backup && sudo cp -r "$(dirname "$0")/backup" /opt/janka/backup && sudo chmod +x /opt/janka/backup/*.sh
sudo tee /etc/systemd/system/janka-kopija.service >/dev/null <<'U'
[Unit]
Description=Янка: ночная копия Google-таблиц
[Service]
Type=oneshot
User=ubuntu
ExecStart=/opt/janka/backup/kopija-tablic.sh
ExecStartPost=/opt/janka/db/import.sh
ExecStartPost=/opt/janka/venv/bin/python /opt/janka/backup/zakrytye-dannye.py
ExecStartPost=/opt/janka/backup/kopija-vne-oracle.sh
TimeoutStartSec=3h
U
sudo tee /etc/systemd/system/janka-kopija.timer >/dev/null <<'U'
[Unit]
Description=Янка: ночная копия Google-таблиц
[Timer]
OnCalendar=*-*-* 02:30:00 UTC
Persistent=true
[Install]
WantedBy=timers.target
U
# 5б. Импорт в базу: Python-окружение, копия репозитория сайта, права на пароль базы
sudo chown root:ubuntu /etc/janka/db.env && sudo chmod 640 /etc/janka/db.env
[ -d /opt/janka/venv ] || sudo python3 -m venv /opt/janka/venv
sudo /opt/janka/venv/bin/pip install -q --upgrade openpyxl "psycopg[binary]" google-auth requests starlette "uvicorn[standard]" psycopg_pool rapidfuzz playwright
sudo rm -rf /opt/janka/db && sudo cp -r "$(dirname "$0")/db" /opt/janka/db
sudo tee /opt/janka/db/import.sh >/dev/null <<'U'
#!/usr/bin/env bash
# свежая копия репозитория (данные local есть только там) + импорт сырого зеркала
set -e
if [ -d /srv/janka/repo/.git ]; then git -C /srv/janka/repo pull -q --depth=1 --rebase=false origin main || (rm -rf /srv/janka/repo && git clone -q --depth=1 https://github.com/artemray/Janka.git /srv/janka/repo)
else git clone -q --depth=1 https://github.com/artemray/Janka.git /srv/janka/repo; fi
/opt/janka/venv/bin/python /opt/janka/db/import_syroe.py
U
sudo chmod +x /opt/janka/db/import.sh && sudo mkdir -p /srv/janka/repo && sudo chown -R ubuntu:ubuntu /srv/janka

# 5в. Ключ робота Google (если задача положила его в ~/sa.json) и ключ для отправки копий в janka-kopii
if [ -s ~/sa.json ]; then sudo install -o root -g ubuntu -m 640 ~/sa.json /etc/janka/sa.json; rm -f ~/sa.json; fi
[ -f ~/.ssh/kopii_ed25519 ] || ssh-keygen -q -t ed25519 -N '' -C 'janka-server -> janka-kopii' -f ~/.ssh/kopii_ed25519
echo "== ключ для janka-kopii (Deploy key, с правом записи):"; cat ~/.ssh/kopii_ed25519.pub

# 5г. API (листы из базы в виде gviz) и синхронизация изменённых таблиц каждые 5 минут
sudo rm -rf /opt/janka/api && sudo cp -r "$(dirname "$0")/api" /opt/janka/api
sudo rm -rf /opt/janka/poisk && sudo cp -r "$(dirname "$0")/poisk" /opt/janka/poisk && sudo mkdir -p /srv/janka/poisk && sudo chown ubuntu:ubuntu /srv/janka/poisk
# Chromium для сборки указателя поиска (ARM64); зависимости — системные пакеты
sudo /opt/janka/venv/bin/playwright install-deps chromium >/dev/null 2>&1 || true
sudo -u ubuntu /opt/janka/venv/bin/playwright install chromium >/dev/null 2>&1 || echo "!! chromium не установился"
sudo tee /etc/systemd/system/janka-api.service >/dev/null <<'U'
[Unit]
Description=Янка: API
After=network.target postgresql.service
[Service]
User=ubuntu
ExecStart=/opt/janka/venv/bin/uvicorn app:app --host 127.0.0.1 --port 8100 --workers 2 --app-dir /opt/janka/api
Restart=always
[Install]
WantedBy=multi-user.target
U
sudo tee /etc/systemd/system/janka-sinhron.service >/dev/null <<'U'
[Unit]
Description=Янка: синхронизация изменённых Google-таблиц
[Service]
Type=oneshot
User=ubuntu
WorkingDirectory=/opt/janka/db
ExecStart=/opt/janka/venv/bin/python /opt/janka/db/sinhron.py
TimeoutStartSec=40min
U
sudo tee /etc/systemd/system/janka-sinhron.timer >/dev/null <<'U'
[Unit]
Description=Янка: синхронизация каждые 5 минут
[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
U

# 5д. Запись «Янки»: тот же Apps Script (tools/pravki-apps-script.gs) в Node.js, замены служб Google — server/zapis/gas.js.
#     До переключения — режим «проба»: своя база-копия janka_proba, письма не уходят, Firestore не трогается.
#     Режим — /etc/janka/zapis-rezhim (proba | rabota); переключает только автор (слово «переключай»).
sudo rm -rf /opt/janka/zapis && sudo cp -r "$(dirname "$0")/zapis" /opt/janka/zapis && sudo chmod +x /opt/janka/zapis/*.sh
[ -f /opt/janka/zapis/pravki-apps-script.gs ] || echo "!! нет pravki-apps-script.gs в server/zapis (задача копирует его из tools/)"
if [ ! -f /etc/janka/proba.key ]; then openssl rand -hex 24 | sudo tee /etc/janka/proba.key >/dev/null; sudo chown root:ubuntu /etc/janka/proba.key; sudo chmod 640 /etc/janka/proba.key; fi
[ -f /etc/janka/zapis-rezhim ] || echo proba | sudo tee /etc/janka/zapis-rezhim >/dev/null
REZHIM=$(cat /etc/janka/zapis-rezhim); LIVE=$(sudo cut -d= -f2- /etc/janka/db.env)
# Переключение (файл server/REZHIM: pauza → rabota). pauza — сервер записи на всё отвечает «идёт переезд»;
# rabota — последняя синхронизация с Google, даты таблицы правок → CET, сервер пишет в живую базу, Google больше не читается.
HOT=$(cat "$(dirname "$0")/REZHIM" 2>/dev/null || true)
if [ -n "$HOT" ] && [ "$HOT" != "$REZHIM" ]; then
  echo "== режим записи: $REZHIM → $HOT"
  if [ "$HOT" = pauza ]; then echo pauza | sudo tee /etc/janka/zapis-rezhim >/dev/null
  elif [ "$HOT" = rabota ] && [ "$REZHIM" = pauza ]; then
    sudo systemctl stop janka-sinhron.timer
    echo "-- последняя синхронизация с Google"; sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/db/sinhron.py 2>&1 | tail -3
    echo "-- даты в CET"; sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/zapis/vremja_cet.py
    echo rabota | sudo tee /etc/janka/zapis-rezhim >/dev/null
    echo "-- письма и воспоминания: последний перенос"; sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/zapis/fs_import.py zhivaja 2>&1 | tail -2
    sudo systemctl start janka-sinhron.timer
  else echo "!! переход $REZHIM → $HOT не предусмотрен — оставляю $REZHIM"; fi
  REZHIM=$(cat /etc/janka/zapis-rezhim)
fi
sudo -u postgres psql -d janka -q -c "GRANT ALL ON SCHEMA public TO janka;" >/dev/null 2>&1 || true
psql "$LIVE" -q -v ON_ERROR_STOP=1 -f /opt/janka/zapis/schema.sql
if [ "$REZHIM" = proba ] || [ "$REZHIM" = pauza ]; then
  sudo -u postgres psql -tAc "select 1 from pg_database where datname='janka_proba'" | grep -q 1 || sudo -u ubuntu /opt/janka/zapis/proba-obnovit.sh vse
  ZDB="${LIVE%/janka}/janka_proba"
  psql "$ZDB" -q -v ON_ERROR_STOP=1 -f /opt/janka/zapis/schema.sql   # новые колонки журнала — и в пробе
else ZDB="$LIVE"; fi
STZ=America/Los_Angeles; [ "$REZHIM" = rabota ] && STZ=Europe/Belgrade   # после переключения таблица правок живёт по CET
printf 'TZ=Europe/Amsterdam\nJANKA_SHEET_TZ=%s\nJANKA_FS=baza\nJANKA_REZHIM=%s\nDATABASE_URL=%s\n' "$STZ" "$REZHIM" "$ZDB" | sudo tee /etc/janka/zapis.env >/dev/null
sudo chown root:ubuntu /etc/janka/zapis.env && sudo chmod 640 /etc/janka/zapis.env
sudo tee /etc/systemd/system/janka-zapis.service >/dev/null <<'U'
[Unit]
Description=Янка: запись (Apps Script в Node.js)
After=network.target postgresql.service
[Service]
User=ubuntu
EnvironmentFile=/etc/janka/zapis.env
ExecStart=/usr/bin/node /opt/janka/zapis/server.js
Restart=always
[Install]
WantedBy=multi-user.target
U

# 5е. Почта: письма из очереди (MailApp скрипта) — через Brevo, раз в минуту; только из живой базы
if [ -s ~/brevo.key ]; then sudo install -o root -g ubuntu -m 640 ~/brevo.key /etc/janka/brevo.key; rm -f ~/brevo.key; fi
sudo tee /etc/systemd/system/janka-pochta.service >/dev/null <<'U'
[Unit]
Description=Янка: отправка писем из очереди (Brevo)
[Service]
Type=oneshot
User=ubuntu
ExecStart=/usr/bin/python3 /opt/janka/zapis/pochta.py
TimeoutStartSec=5min
U
sudo tee /etc/systemd/system/janka-pochta.timer >/dev/null <<'U'
[Unit]
Description=Янка: почта раз в минуту
[Timer]
OnBootSec=1min
OnUnitActiveSec=1min
[Install]
WantedBy=timers.target
U

sudo systemctl daemon-reload && sudo systemctl enable --now janka-kopija.timer
sudo systemctl enable --now janka-pochta.timer
sudo systemctl enable janka-zapis && sudo systemctl restart janka-zapis
sudo systemctl enable janka-api && sudo systemctl restart janka-api && sudo systemctl enable --now janka-sinhron.timer
if [ ! -d "/srv/janka/backup/tablicy/$(date -u +%F)" ]; then
  echo "== первая копия таблиц"; sudo -u ubuntu /opt/janka/backup/kopija-tablic.sh | tail -1
  grep "^НЕТ" "/srv/janka/backup/tablicy/$(date -u +%F)/otchet.txt" | head -40 || true
fi
if [ -z "$(sudo -u postgres psql -d janka -tAc "select 1 from pg_tables where tablename='importy'")" ] || [ "${IMPORT:-0}" = 1 ]; then
  echo "== импорт в базу"; sudo -u ubuntu /opt/janka/db/import.sh || echo "!! импорт: есть ошибки или расхождения (см. выше)"
fi
if [ -f /etc/janka/sa.json ]; then echo "== закрытые данные"; sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/backup/zakrytye-dannye.py || true; fi
if [ -f "$(dirname "$0")/SVERKA_V" ]; then echo "== сверка владельцев: база = Apps Script"; sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/db/sverka_vladenij.py 2>&1 | tail -45 || true; fi
echo "== журнал записи: запросы без ответа"; sudo -u ubuntu env $(sudo cat /etc/janka/zapis.env | xargs) node /opt/janka/zapis/povtor.js 2>&1 | tail -20
if [ -f "$(dirname "$0")/REPETICIJA" ]; then echo "== повтор действий с репетиции: $(cat "$(dirname "$0")/REPETICIJA")"; sudo systemctl stop janka-zapis
  sudo -u ubuntu env $(sudo cat /etc/janka/zapis.env | xargs) node /opt/janka/zapis/repeticija.js $(cat "$(dirname "$0")/REPETICIJA") 2>&1 | tail -20; sudo systemctl start janka-zapis; fi
if [ -f "$(dirname "$0")/VEST" ]; then echo "== вести Возного"; sudo systemctl stop janka-zapis
  sudo cp "$(dirname "$0")/VEST" /tmp/janka-vest.json && sudo chmod 644 /tmp/janka-vest.json
  sudo -u ubuntu env $(sudo cat /etc/janka/zapis.env | xargs) node /opt/janka/zapis/vest.js /tmp/janka-vest.json 2>&1 | tail -10; sudo systemctl start janka-zapis; fi
if [ -f "$(dirname "$0")/POVTOR" ]; then echo "== повтор запросов: $(cat "$(dirname "$0")/POVTOR")"; sudo systemctl stop janka-zapis
  sudo -u ubuntu env $(sudo cat /etc/janka/zapis.env | xargs) node /opt/janka/zapis/povtor.js $(cat "$(dirname "$0")/POVTOR") 2>&1 | tail -40; sudo systemctl start janka-zapis; fi
echo "== почта"; sudo -u ubuntu python3 /opt/janka/zapis/pochta.py proverka
if [ -f "$(dirname "$0")/POCHTA_TEST" ]; then sudo -u ubuntu python3 /opt/janka/zapis/pochta.py test; sleep 2; psql "$LIVE" -XAtc "select 'пробное письмо: ' || coalesce('отправлено, Brevo ' || id_servisa, 'не ушло: ' || oshibka) from pochta_ochered where tema like 'Проверка почты сервера%' order by id desc limit 1" | sed -E 's/[^ "@<]+@[^ "@>]+\.[A-Za-z]{2,}/•@•/g'; fi
if [ -f "$(dirname "$0")/FS_IMPORT" ]; then echo "== письма и воспоминания: Firestore → база"; sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/zapis/fs_import.py $(cat "$(dirname "$0")/FS_IMPORT") 2>&1 | tail -5; fi
if [ -f "$(dirname "$0")/PROBA_Z" ] && [ "$REZHIM" = rabota ]; then echo "== проба всех действий записи (временный сервер записи в режиме пробы, база-копия janka_proba)"
  PDB="${LIVE%/janka}/janka_proba"
  # копия базы для пробы: если её нет — или в флаге слово «obnovit» (свежая копия живой базы, 05.12.2026)
  if grep -q obnovit "$(dirname "$0")/PROBA_Z" || ! sudo -u postgres psql -tAc "select 1 from pg_database where datname='janka_proba'" | grep -q 1; then echo "== свежая копия базы для пробы"; sudo -u ubuntu /opt/janka/zapis/proba-obnovit.sh vse >/dev/null 2>&1 || echo "!! копия для пробы не обновлена"; fi
  psql "$PDB" -q -v ON_ERROR_STOP=1 -f /opt/janka/zapis/schema.sql >/dev/null 2>&1 || true
  sudo -u ubuntu env TZ=Europe/Amsterdam JANKA_SHEET_TZ=Europe/Belgrade JANKA_FS=baza JANKA_REZHIM=proba PORT=8209 DATABASE_URL="$PDB" nohup /usr/bin/node /opt/janka/zapis/server.js >/tmp/zapis-proba.log 2>&1 &
  PRP=$!; for i in $(seq 1 60); do curl -s -m 5 http://127.0.0.1:8209/ >/dev/null && break; sleep 2; done   # 05.12.2026: запуск бывает дольше 4 с
  curl -s -m 5 http://127.0.0.1:8209/ >/dev/null || { echo "!! временный сервер пробы не ответил за 2 минуты:"; tail -5 /tmp/zapis-proba.log | sed -E 's/[^ "@]+@[^ "@]+\.[A-Za-z]{2,}/•@•/g'; }
  sudo -u ubuntu env JANKA_NODE=http://127.0.0.1:8209/ timeout 1200 /opt/janka/venv/bin/python /opt/janka/zapis/proba_zapisi.py 2>&1 | sed -E 's#[a-z]+://[^ ]*@[^ ]*#‹адрес базы›#g; s/[^ "@]+@[^ "@]+\.[A-Za-z]{2,}/•@•/g' | tail -90 || true
  sudo kill $PRP 2>/dev/null; sleep 1; curl -s -m 2 http://127.0.0.1:8209/ >/dev/null && echo "!! временный сервер пробы ещё жив" || echo "-- временный сервер пробы остановлен"; curl -s -m 3 http://127.0.0.1:8200/ | head -c 80; echo
elif [ -f "$(dirname "$0")/PROBA_Z" ]; then echo "== проба всех действий записи (база-копия janka_proba)"; sudo -u ubuntu timeout 1200 /opt/janka/venv/bin/python /opt/janka/zapis/proba_zapisi.py 2>&1 | sed -E 's#[a-z]+://[^ ]*@[^ ]*#‹адрес базы›#g; s/[^ "@]+@[^ "@]+\.[A-Za-z]{2,}/•@•/g' | tail -80 || true; fi
if [ -f "$(dirname "$0")/MESTO_OP.json" ]; then echo "== правка строки «Операций» (место или сумма)"; sudo systemctl stop janka-zapis
  sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/zapis/operacii_mesto.py "$(dirname "$0")/MESTO_OP.json" 2>&1 | tail -10; sudo systemctl start janka-zapis; fi
if [ -f "$(dirname "$0")/GROSHI" ]; then echo "== пересчёт грошей (списки избирателей): $(cat "$(dirname "$0")/GROSHI")"
  if [ "$(cat "$(dirname "$0")/GROSHI")" = zhivaja ]; then sudo systemctl stop janka-zapis; sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/zapis/groshi_pravka.py zhivaja "$(dirname "$0")/GROSHI_PLAN.json" 2>&1 | tail -60; sudo systemctl start janka-zapis
  else sudo -u ubuntu /opt/janka/venv/bin/python /opt/janka/zapis/groshi_pravka.py proba 2>&1 | tail -80; fi; fi
if [ -f "$(dirname "$0")/DUBLI" ]; then echo "== двойники мест: $(cat "$(dirname "$0")/DUBLI")"; sudo -u ubuntu git -C /srv/janka/repo pull -q --depth=1 --rebase=false origin main 2>/dev/null || true
  sudo -u ubuntu timeout 900 /opt/janka/venv/bin/python /opt/janka/zapis/mesta_dubli.py $(cat "$(dirname "$0")/DUBLI") 2>&1 | sed -E 's/[^ "@]+@[^ "@]+\.[A-Za-z]{2,}/•@•/g' | tail -80; fi
if [ -f "$(dirname "$0")/OSHIBKI" ]; then echo "== сводка ошибок за $(cat "$(dirname "$0")/OSHIBKI") дн."; sudo timeout 600 python3 /opt/janka/zapis/oshibki.py $(cat "$(dirname "$0")/OSHIBKI") 2>&1 | tail -250; fi
if [ -f "$(dirname "$0")/OTLADKA" ]; then echo "== отладка сверки"; sudo -u ubuntu timeout 600 /opt/janka/venv/bin/python /opt/janka/zapis/otladka.py $(cat "$(dirname "$0")/OTLADKA") 2>&1 | sed -E 's/[^ "@]+@[^ "@]+\.[A-Za-z]{2,}/•@•/g' | tail -120 || true; fi
if [ -f /srv/janka/sverka-gas.log ] && [ ! -f "$(dirname "$0")/SVERKA_G" ]; then echo "== прошлая сверка записи ($(date -r /srv/janka/sverka-gas.log -u +%H:%M) UTC)"; grep -E "расхождений [0-9]+$|обновлена" /srv/janka/sverka-gas.log | tail -20; fi   # только итоги: подробности содержат имена (журнал задач публичный)
if [ -f "$(dirname "$0")/SVERKA_G" ] && ! systemctl is-active -q janka-sverka-gas; then echo "== сверка записи: Node.js на сервере = Apps Script в Google"; curl -s http://127.0.0.1:8200/; echo
  sudo -u ubuntu timeout 900 /opt/janka/venv/bin/python /opt/janka/zapis/sverka_gas.py $(cat "$(dirname "$0")/SVERKA_G") > /tmp/sverka-gas.log 2>&1 || echo "!! сверка не дошла до конца (15 мин)"
  # только итоги: подробности содержат имена и UID (журнал публичный, 03.12.2026)
  grep -E "расхождений [0-9]+$|обновлена|не дошла" /tmp/sverka-gas.log | tail -40; sudo -u ubuntu cp /tmp/sverka-gas.log /srv/janka/sverka-gas.log; fi
if [ -f "$(dirname "$0")/SVERKA_Z" ]; then echo "== сверка действий: сервер = Apps Script"; sleep 3; sudo -u ubuntu timeout 1200 /opt/janka/venv/bin/python /opt/janka/db/sverka_zapis.py "$(cat "$(dirname "$0")/SVERKA_Z")" 2>&1 | tail -120 || true; fi
echo "== API"; sleep 2; curl -s http://127.0.0.1:8100/api/zdorove -o /tmp/zdorove.json || true; head -c 400 /tmp/zdorove.json; echo   # без «| head»: curl иначе падает с кодом 23
if [ -f /srv/janka/sverka.json ]; then echo "== последняя сверка сервер = Google ($(date -r /srv/janka/sverka.json -u +%H:%M) UTC)"; jq -r '"совпало \(.sovpalo), расхождений \(.rashozhdenija)", (.podrobno|to_entries[:30][]|"  \(.key) — \(.value|if type=="array" then join("; ") else . end)")' /srv/janka/sverka.json | cut -c1-300; fi
if [ -f "$(dirname "$0")/SVERKA" ] && ! systemctl is-active -q janka-sverka; then echo "== сверка запущена в фоне"; sudo systemctl reset-failed janka-sverka 2>/dev/null || true; sudo systemd-run -q --unit=janka-sverka --uid=ubuntu --working-directory=/opt/janka/db /opt/janka/venv/bin/python sverka_gviz.py; fi
VNE=0   # копия вне Oracle — ночью; при настройке не повторяем
if [ "${VNE:-1}" = 1 ]; then echo "== копия вне Oracle"; sudo -u ubuntu /opt/janka/backup/kopija-vne-oracle.sh 2>&1 | tail -4 || echo "!! копия вне Oracle не отправлена (ключ ещё не добавлен?)"; fi

# 6. Сводка
echo "== версии"; psql --version; caddy version; echo "== диски"; df -h / | tail -1; free -h | sed -n 2p
echo "== проверка с самого сервера"; curl -s -o /dev/null -w "http %{http_code}\n" http://127.0.0.1/
echo "== готово"
