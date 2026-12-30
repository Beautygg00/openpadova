# The 3D city: guide for agents

The centre of Glasgow as a 3D world in the browser: TypeScript, three.js with WebGPU, Vite. No server and no keys. Run the commands below from `ways/3d` after the initial directory change. Only want the data? It is in [`data/`](../../data/README.md), with [a guide of its own](../../AGENTS.md).

## Start

```bash
cd ways/3d
npm install
npm start            # serves the bundled city locally
npm run check        # types; must pass
```

Needs Node 22 or newer. Pictures need Google Chrome.

## Build a building

1. **Find its number.** Well-known ones are in [docs/wanted.md](docs/wanted.md). Any other: `npm run houses -- --at 55.86234,-4.23692 --r 70` lists the buildings round a place, with number, front, year, storeys and how each is drawn now.
2. **See how it stands today:** `npm run look -- 282 --out shots/before.png`, then open the picture. `--side s` chooses the front, `--far 30 --eye 4` the place of the camera in metres.
3. **Find out what the real one looks like,** from the sources below. Write down storeys, windows across each front, stone, roof, doors, and what makes it itself. Look at the date of every photo: buildings get cleaned, harled and altered, and the newest wins. Never fill a gap with a guess and call it a fact: say in the pull request what you could not find.
4. **Choose the smallest way that does it justice:**
   - **Describe it.** An entry in `src/features/blocks/facts/<area>.json`. The words are in [docs/houses.md](docs/houses.md). Right for most of a street.
   - **Draw its fronts by hand.** A builder in `src/features/blocks/houses/<area>.ts`, for one with a shape of its own on an ordinary outline. See the builder interfaces in `src/features/blocks/houses.ts` and drawing helpers in `pen.ts` and `kit.ts`.
   - **Model it whole.** A landmark in `src/features/landmarks/places/<name>.ts`, for churches, monuments, and everything with a roof or plan of its own. Copy `example.ts`; the tools are in `../kit.ts`, `../parts.ts` and `../paints.ts`. `takes` says which plain building stood there; the next `npm start` or `look` clears it and writes `<name>.taken.json` beside your file, which belongs in the pull request. In a landmark `x` runs to the right and `z` out of its front, as one stands before it; `facing` is the compass bearing of that front. The true outline is in `../../data/glasgow/buildings-centre.geojson`, where `in_3d` holds the numbers used here, and `frame()` in `../kit.ts` turns its longitudes and latitudes into the landmark's own metres.

   A new file in any of these folders is found by itself.
5. **Look again:** `npm run look -- 282 --out shots/after.png`. A landmark has no number any more: use the name of its file, `npm run look -- provands-lordship --side w`. From anywhere else: `npm run picture -- --ll 55.86230,-4.23640,270 --eye 3 --tilt 5 --own --skip people,cars,vehicles --out shots/after.png` (latitude, longitude, the way you look in degrees from north; `--tilt` looks up). Compare it with the real one, every front that can be seen, near and far. Put right what differs and look again. The first try is never the last.
6. **Optional credit.** Add a public display name to `public/makers.json` only with the contributor’s permission. For example, `{ "what": "People's Palace", "by": "A name" }`. A public `url` is optional.
7. **Put the facts back.** Year, architect, storeys, with their source: one line each in `data/glasgow/facts.csv`, as [the data guide](../../AGENTS.md#put-a-fact-back) says. Then everything else made with the data has them too.
8. `npm run check`, then one pull request for each building, with the pictures before and after and where the facts come from.

## Sources

Good: photos the contributor owns. [Geograph](https://www.geograph.org.uk) and [Wikimedia Commons](https://commons.wikimedia.org), with the photographer named. The listed building texts of [Historic Environment Scotland](https://portal.historicenvironment.scot), which describe fronts window by window. OpenStreetMap.

Never: anything from Google or Apple, Street View included. Photos that are not openly licensed. Logo files. Real people. Murals and other living artists' work without their permission.

## Change the 3D city

Everything one sees or does is a folder in `src/features`, found by itself. Delete a folder and the rest goes on; the bicycle is `rider`, its title and maps are `journey`.

A new one is `src/features/<name>/index.ts`:

```ts
import type { Feature } from '../../core/types';
export const feature: Feature = {
  name: 'hello',
  init(ctx) { /* add to ctx.scene */ },
  frame(dt, ctx) { /* every picture */ },
};
```

`src/core/types.ts` says everything `ctx` holds: the scene, the camera, the streets as a graph, the ground and its height, light, weather, input. Set `ctx.cameraman` to move the camera yourself.

- Metres. `x` is east, `z` is south, `y` is up. The middle is 55.8555, -4.2325.
- The city comes in tiles of 256 m (`public/world/tiles`, read by `src/core/tile.ts`). Streets are in `public/world/graph.bin`.
- Work on a tile happens in a worker (`build.ts` in most features). Keep `frame` light.
- `?only=ground,buildings,blocks` or `?skip=people,cars` in the address shows part of the city.

## Rules

- Change only what the task needs. One building or one thing for each pull request.
- Get contributor approval before publishing issues, pull requests or credits.
- The city files in `public/world/` are bundled with this repository. Do not include local downloads or generated archives in a contribution.
- What you add goes out under the licences here: [code](../../LICENSE) MIT, [models CC BY 4.0](../../DATA-LICENCE.md), city data ODbL.
