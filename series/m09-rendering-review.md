# M09 rendering review

18 December 2026 MYT · Local Astra Bay build

The scene runs in vanilla JavaScript with Three.js 0.187.0 on WebGL 2. M09 constructs geometry and materials in code, including the track, foliage, train and water. The review covered project documentation and repositories. Only the game's own renderer was implemented and timed. No external library was installed or copied.

| Project reviewed | Decision for this view |
|---|---|
| [postprocessing](https://github.com/pmndrs/postprocessing) | Keep bright values in a linear half-float buffer until the final tone mapping pass. Use the installed Three.js fullscreen helper for a fixed sequence of effects. |
| [N8AO](https://github.com/N8python/n8ao) | Adapt the half-resolution and depth-aware reconstruction approach to the existing depth buffer. Use a custom sampler with 20 taps per half-resolution pixel. |
| [three-good-godrays](https://github.com/Ameobea/three-good-godrays) | Use the same directional shadow as the canopy. The custom light integration uses hardware comparison samples of the PCF depth texture. Limit the effect to 16 m to avoid obscuring distant hills. |
| [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) and [ThreeRT](https://github.com/meshy-dev/ThreeRT) | Consider for a separate render experiment. Switching renderers would require reconciling the custom water, sky, glass, animated train and tunnel shaders with a different lighting pipeline. The offline browser build retains WebGL 2. |
| [Rapier](https://github.com/dimforge/rapier/tree/master/typescript) and [Ammo.js](https://github.com/kripken/ammo.js/) | Retain the train-relative controller and scripted motion. The scene needs accurate door clearance and continuity between route sections. No new dynamic objects need rigid-body simulation. |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Current collisions use bounds and aisle limits. The paving reflection uses the on-screen depth buffer. Neither operation searches the scene's triangles. |
| [glTF Transform](https://gltf-transform.dev/) and [gltfpack](https://github.com/zeux/meshoptimizer/tree/master/gltf) | Revisit if externally authored model assets are introduced. The current scene has no glTF files to optimize. |
| [React Three Fiber](https://github.com/pmndrs/react-three-fiber), [Drei](https://github.com/pmndrs/drei) and [React Postprocessing](https://github.com/pmndrs/react-postprocessing) | These projects integrate with React. The existing scene graph and frame loop already expose the data the lighting needs. |
| [Needle Engine](https://needle.tools/), [Rogue Engine](https://rogueengine.io/) and the [Three.js games catalogue](https://github.com/jawnzilla/threejs-game-resources) | Keep the existing project and single-file local preview. Moving to an editor or changing the asset pipeline would not address the main lighting problems visible from the entrance. |

## Limits

Paving reflections can only show objects visible to the camera. Gate and train reflections share a static station capture. Thin details can shimmer, and the outer foliage still uses crossed sprays. The half-float effects require floating-point render target support. A direct draw path handles browsers missing that extension. Only one GPU was measured. The default focus keeps both the platform signs and moving train readable.

[Measurements and milestone history](m09-work.md) · [Matched lighting comparison](m09-preview/light.html) · [Full patch from M08](m09-preview/station.patch)
