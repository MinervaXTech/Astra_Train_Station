# M08 · Astra Bay station materials

Open [index.html](index.html) in a desktop browser. Drag the divider across the entrance to compare M07 with M08. Each still is a 1600 × 900 game render at 1.54 m eye height, with the controls hidden. The [concept](concept.png) is the art reference.

[Walk from the entrance](play.html#bay) · [Stand beside the pillar](play.html#pillar) · [Watch the arrival](play.html#arrival) · [Original start](play.html)

The game runs offline with WebGL 2. Drag to look. Use WASD to walk, E at an unlocked door, F beside a seat and T to depart. The arrival starts four seconds before the train parks. Reload to replay it.

## What changed

- The foreground pillars have enamel worn near the splice, edge seams, washers and hex heads. Cedar strips follow the canopy slope and the bench slats have eased edges. The paving responds differently to grazing light on polished areas and pitted joints.
- The near planters use individual folded leaves and small clusters of flowers. Fittings and plants use shared geometry. Common finishes repeat along the platform. The train body, distant hills and housing retain their M07 style.
- Gate glass samples the station captured at startup. Reflections change with viewing angle. The static capture approximates reflections at more distant bays and excludes the moving train, which remains visible through the panels.

## Comparison

The first pass showed a uniform roof, blocky fasteners and flower heads, and weak reflections. Later passes added occlusion around rafters, varied grain, worn corners, softer contact shadows and a view-dependent glass surface. The original concept has finer distant detail and more weathering on the train.

Both versions use the same camera position and angles. The train comparison is taken 37.6 seconds into the 39-second ride, while the status reads Arriving. No editing or concept imagery is composited into the game renders.

| View | X | Z | Yaw in radians | Pitch in radians |
|---|---:|---:|---:|---:|
| Entrance | -1.22 | 28.45 | -.235 | -.038 |
| Pillar | .07 | 27.33 | -.67 | -.395 |
| Arriving train | -1.70 | 20.40 | .286 | -.066 |
| Bench | 1.19 | 23.46 | -.70 | -.51 |
| Gate glass | -2.12 | 17.93 | .98 | -.41 |

The [source patch](station.patch) applies to the game files in ep01-m07 at c96428ac412050574d51bcac31e630f391ef72a8. It is already applied in Astra Train Station V2. The older carriage preview in M08 and the M11 station preview remain intact.

## Sliding comparisons

[Full reel with five chapters](videos/astra-bay-m07-m08.mp4) · [Download all six videos](videos/astra-bay-comparisons.zip)

[Entrance](videos/01-entrance.mp4) · [Pillar](videos/02-pillar.mp4) · [Arriving train](videos/03-train.mp4) · [Cedar bench](videos/04-bench.mp4) · [Gate glass](videos/05-glass.mp4)

Each silent 10-second MP4 cycles from a split view through M07 and M08 and back to the split. Only the divider and labels move. The 1600 × 900 source frames are scaled to 1920 × 1080 for a 60 fps edit. The combined reel runs 50 seconds.
