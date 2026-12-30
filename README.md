# Padova in bici

**Il centro di Padova in 3D, da girare in bicicletta nel browser.**

### [▶ Gioca adesso](https://beautygg00.github.io/openpadova/)

[![La schermata iniziale: la scritta PADOVA sopra Prato della Valle](docs/immagini/inizio.jpg)](https://beautygg00.github.io/openpadova/)

> **Questo è un rifacimento di [Open Glasgow](https://github.com/thedigidon/open-glasgow).**
> Il motore, la bici, le persone, le auto, gli alberi e buona parte dei materiali vengono da lì. Qui Glasgow ha lasciato il posto a Padova: strade, case, monumenti, testi e tavole di caricamento.

## Che cos'è

Si parte in volo sopra i tetti, poi si atterra in sella in Prato della Valle. Da lì si va dove si vuole: attorno all'Isola Memmia con il canale e le 78 statue, sotto Santa Giustina, davanti alla Loggia Amulea, fino al Santo. Ci sono 18 luoghi da trovare, ognuno con una piccola scheda.

Si può cambiare l'ora del giorno e il meteo, scendere dalla bici e camminare, scattare fotografie e registrare il giro. Non serve un account e non c'è niente da installare.

![Padova dall'alto: Prato della Valle con l'Isola Memmia e, in fondo a sinistra, Santa Giustina](docs/immagini/dall-alto.jpg)

| In sella | Una tavola di caricamento |
| --- | --- |
| ![In bici in Prato della Valle](docs/immagini/in-bici.jpg) | ![La tavola di Santa Giustina](docs/immagini/santa-giustina.jpg) |

È un omaggio non ufficiale e senza scopo di lucro. La città è una ricostruzione: strade e piante degli edifici seguono OpenStreetMap, ma molte facciate sono semplificate o ricavate da regole, quindi non aspettarti ogni casa identica al vero.

## Comandi

| Tasto | Cosa fa |
| --- | --- |
| W, S, A, D | pedala, frena, sterza |
| Maiusc | pedala forte, a piedi corri |
| Spazio | frena, a piedi salta |
| E | scendi dalla bici, risali |
| C | cambia vista |
| B | campanello |
| M | mappa |
| T, Y | ora del giorno, meteo |
| F | fotografia |
| L | registra il giro |
| R | torna sulla strada |
| Esc | impostazioni |

Su telefono e tablet i comandi sono sullo schermo.

## Sul tuo computer

Serve [Node.js](https://nodejs.org) 22 o più recente.

```bash
git clone https://github.com/Beautygg00/openpadova.git
cd openpadova
npm ci
npm run dev
```

Sul Mac basta anche un doppio clic su `Avvia.command`. Come rigenerare la città dai dati è spiegato in [LEGGIMI.md](LEGGIMI.md). A ogni modifica su `main` il sito si aggiorna da solo.

## Crediti

Questo gioco esiste grazie al lavoro di altri.

**Da dove nasce**

- **[Open Glasgow](https://github.com/thedigidon/open-glasgow)**, dei suoi autori: il progetto di cui questo è il rifacimento. Codice MIT, modelli e materiali propri CC BY 4.0, modificati per questa edizione.
- **[Ride Around SF](https://github.com/asadbekdev/ride-around-sf)** di Asadbek Noyibjonov, da cui nasce Open Glasgow. Licenza MIT.
- **Bike Around NYC** di @anmoltukrel, che ha ispirato Ride Around SF.

**La città**

- Mappa e dati: **© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)**, licenza [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Anche la banca dati ricavata, in `public/world`, è disponibile con la stessa licenza.
- Altezze, colori, portici e posizione delle statue: OpenStreetMap e appunti di **SS80 Racing**.

**Modelli, materiali e suoni**

- Persone e animazioni: Microsoft / Rocketbox Studios (MIT).
- Chi pedala (CC BY 4.0): DJMaesen, cahendricks, assetfactory, abazibiz, MR.Sirapop, Alexander Antipov, AlvaWong.
- Auto (CC BY 4.0): Antonis_zks, Casacade Models, 3DDomino, razor24, vershinin.nvkz, Peter_D, memoov, minghauLoh, David_Holiday.
- Animali (CC BY 4.0): tomkranis, Bwinji Shamutete, Dayvable, Lizzy Koopa.
- Texture e alberi (CC0): ambientCG, e da Poly Haven Charlotte Baglioni, Dimitrios Savva e Rob Tuytel.
- Suoni: gli autori di radio aporee, Freesound, Wikimedia Commons, BigSoundBank e OpenGameArt, elencati uno per uno nei crediti completi.
- Caratteri: The Archivo Project Authors, Colophon Foundry e gli altri autori elencati nei crediti (SIL OFL 1.1).

**Codice**

- [three.js](https://threejs.org) (MIT) ed [earcut](https://github.com/mapbox/earcut) di Mapbox (ISC).

L'elenco completo, con ogni autore, opera e licenza, comprese le parti di Glasgow rimaste nel repository, è nella **[pagina dei crediti](https://beautygg00.github.io/openpadova/credits.html)** e in [`public/credits.json`](public/credits.json).

## Licenze

| Che cosa | Licenza |
| --- | --- |
| Codice | [MIT](LICENSE) |
| Modelli e materiali di Open Glasgow | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.it) |
| Dati della città | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Modelli, suoni, texture e caratteri di terzi | quella indicata per ognuno nei crediti |

I testi sono in [NOTICES.txt](NOTICES.txt), [LICENSE](LICENSE) e [LICENSE-ride-around-sf](LICENSE-ride-around-sf). Nomi e marchi appartengono ai rispettivi proprietari.
