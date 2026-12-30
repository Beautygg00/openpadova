# Describing a house

One entry for each house, under its number. Say what you know and leave out the rest. If its number is already in one of the files, change it there.

```json
{
  "906": { "kind": 4, "mat": "blond", "year": 1875, "storeys": 5, "bays": 7, "family": "palazzo", "ground": "arch" }
}
```

| Word | What it says |
| --- | --- |
| `kind` | a number here: `4` built before about 1955, `5` since |
| `mat` | the wall: `blond` `red` `grey` `brick` `buffbrick` `roughcast` `render` `glass` `concrete` `faience` `black` `portland` `terracotta` `metal` |
| `colour`, `trim` | the wall and its mouldings, such as `"#b7a58a"` |
| `storeys`, `heights` | how many, the street floor included, and how high each is in metres |
| `bays` | columns of windows on the longest front |
| `window` | `sash` `pair` `three` `arch` `segment` `square` `wide` `tall` `small` |
| `ground` | the street floor: `shop` `arch` `rustic` `plain` `windows` `glass` |
| `crown` | the top: `cornice` `parapet` `balustrade` `stepped` `mansard` `attic` `dome` `turret` `pediment` `gables` `flat` `setback` |
| `corner` | `square` `chamfer` `round` `turret` `plain` |
| `family` | the style. All of them are in `src/features/blocks/words.ts` |
| `fronts` | several houses in one outline, left to right: `[{ "w": 12, "mat": "red" }, { "w": 9 }]`, `w` in metres |
| `sides` | a front that differs: `{ "n": { "mat": "brick" } }` |

If no words fit, build it by hand: copy `src/features/blocks/houses/_example.ts`.
