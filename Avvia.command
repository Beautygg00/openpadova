#!/bin/bash
# Avvia Padova in bici sul Mac: doppio clic. Il gioco resta su questo computer (127.0.0.1).
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1

fine() { echo; echo "$1"; echo; read -r -p "Premi Invio per chiudere questa finestra. " _; exit 1; }

echo "Padova in bici"; echo
command -v node >/dev/null 2>&1 || fine "Serve Node.js, versione 22 o più recente. Scaricalo da https://nodejs.org (versione LTS), installalo e fai di nuovo doppio clic su Avvia.command."
V=$(node -p 'process.versions.node.split(".")[0]')
[ "$V" -ge 22 ] 2>/dev/null || fine "Hai Node.js $(node -v), ma serve la versione 22 o più recente. Aggiornalo da https://nodejs.org e riprova."

# vite manca, oppure node_modules arriva da un altro sistema (i pezzi nativi sono diversi)
# .package-lock.json lo scrive npm solo a installazione finita: se manca, quella di prima si è interrotta
if [ ! -f node_modules/.package-lock.json ] || ! node -e 'import("vite").then(()=>process.exit(0),()=>process.exit(1))' >/dev/null 2>&1; then
  echo "Primo avvio: installo i componenti. Serve internet, ci vuole qualche minuto."
  PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-audit --no-fund || fine "Installazione non riuscita. Controlla la connessione a internet e riprova."
fi

# la versione pronta si rifà solo quando il gioco è cambiato
if [ ! -f dist/index.html ] || [ -n "$(find src public places index.html vite.config.ts package.json -newer dist/index.html -type f -print 2>/dev/null | head -n 1)" ]; then
  echo "Preparo la città: circa un minuto."
  npx vite build --logLevel warn || fine "Preparazione non riuscita. Il messaggio qui sopra dice che cosa manca."
fi

PORTA=$(node -e 'const s=require("net").createServer();s.once("error",()=>s.listen(0,"127.0.0.1"));s.once("listening",()=>{const n=s.address().port;s.close(()=>console.log(n))});s.listen(4780,"127.0.0.1")')
URL="http://127.0.0.1:$PORTA/"
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port "$PORTA" --strictPort --logLevel warn &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT; trap 'exit 0' INT TERM HUP
for _ in $(seq 1 60); do
  kill -0 $SERVER 2>/dev/null || fine "Il gioco non è partito. Il messaggio qui sopra dice perché."
  curl -s -o /dev/null "$URL" && break; sleep .25
done
echo; echo "Pronto: $URL"
echo "Lascia aperta questa finestra mentre giochi. Per uscire chiudila, oppure premi Ctrl+C."
[ -n "$NIENTE_BROWSER" ] || open "$URL" 2>/dev/null || xdg-open "$URL" 2>/dev/null
wait $SERVER
