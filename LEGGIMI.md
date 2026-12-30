# Padova in bici

Il centro di Padova in 3D, da girare in bicicletta nel browser: Prato della Valle, Santa Giustina, il Santo e le vie intorno.

## Avvio

Sul Mac fai doppio clic su `Avvia.command`. La prima volta installa i componenti e prepara la città, poi apre il browser. Serve [Node.js](https://nodejs.org) 22 o più recente.

Se il Mac blocca il file, fai clic destro su `Avvia.command`, scegli Apri e conferma.

Da terminale:

```bash
npm ci
npm run dev        # versione di lavoro
npm run build      # versione finita, nella cartella dist
```

Il gioco non chiama servizi esterni. Impostazioni, luoghi trovati e giri registrati restano nel browser.

## Tasti

| Tasto | Cosa fa |
| --- | --- |
| W, S, A, D | pedala, frena, sterza |
| Maiusc | pedala forte, a piedi corri |
| Spazio | frena, a piedi salta |
| E | scendi dalla bici, risali |
| C | cambia vista |
| B | campanello |
| M | mappa |
| T, Y | cambia ora del giorno, cambia meteo |
| F | fotografia |
| L | registra il giro |
| R | torna sulla strada |
| O | audio acceso o spento |
| Esc o P | impostazioni |

I tasti si cambiano in Impostazioni, scheda Tasti. Su telefono e tablet i comandi sono sullo schermo.

## Rigenerare la città

I dati di OpenStreetMap sono in `strumenti/dati`. Servono Python 3 con `numpy`, `shapely` e `Pillow`.

```bash
python3 strumenti/prato.py       # canale, ponti e statue del Prato
python3 strumenti/citta.py       # strade, edifici, alberi e arredi
python3 strumenti/mappa_ui.py    # mappa del gioco
python3 strumenti/verifica_vie.py # controlla corsie, marciapiedi e vie interrotte
python3 strumenti/suoni_ui.py    # campane, bar e negozi che si sentono
```

Le larghezze delle carreggiate misurate a mano sono in `strumenti/larghezze.json`, per nome della via o per numero OpenStreetMap; le altre si ricavano dai marciapiedi e dalle case. `strumenti/bordo.py` riscarica le vie e le case ai bordi della zona (serve anche `pyarrow`).

I testi dei luoghi sono in `public/journey/places.json`, il volo iniziale in `places/padova/flight.ts`.

## Crediti

- Basato su [Open Glasgow](https://github.com/thedigidon/open-glasgow): codice MIT, modelli CC BY 4.0.
- Open Glasgow nasce da [Ride Around SF](https://github.com/asadbekdev/ride-around-sf) di Asadbek Noyibjonov, licenza MIT.
- Mappa e dati della città: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licenza ODbL. Vie e case ai bordi: OpenStreetMap tramite [Overture Maps](https://overturemaps.org).
- Altezze, colori e portici: OpenStreetMap e appunti di SS80 Racing.

L'elenco completo è in `public/credits.html`, le licenze in `NOTICES.txt` e `LICENSE-ride-around-sf`.
