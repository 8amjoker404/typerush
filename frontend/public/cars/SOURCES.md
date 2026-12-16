# TypeRush vehicle assets

Mint lists the six source models under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The downloads are processed locally and shipped with the game. No third-party API is needed at runtime.

| File | TypeRush name | Source GLB |
|---|---|---|
| 0.glb | Comet GT | [1960s Fastback Coupe](https://mint.gg/free-3d-models/1960s-fastback-coupe) |
| 1.glb | Glacier RS | [Blue Sports Car](https://mint.gg/free-3d-models/blue-sports-car) |
| 2.glb | Viper S | [1950s European Sports Car](https://mint.gg/free-3d-models/1950s-european-sports-car) |
| 3.glb | Phantom RX | [Track Only Hypercar](https://mint.gg/free-3d-models/track-only-hypercar) |
| 4.glb | Mint Evo | [Blue Rally Hatchback](https://mint.gg/free-3d-models/blue-rally-hatchback) |
| 5.glb | Ember X | [Baja Trophy Truck](https://mint.gg/free-3d-models/baja-trophy-truck) |

## Asset preparation

Download each original GLB under its page slug followed by .glb in a separate working directory. Install NumPy, Pillow and SciPy in a Python virtual environment. From that directory run the following command, substituting the absolute path of your frontend directory.

```sh
python /path/to/frontend/tools/prepare_cars.py /path/to/frontend/public/cars
```

The script targets these six source layouts. It normalizes the axes and scale, smooths surfaces across UV seams, cuts out baked wheels, splits glass at the cabin contours, stores wheel fitment in node extras and packs paint masks into the red channel of the roughness and metalness texture. The mobile set uses 512-pixel textures in place of the desktop set's 1024-pixel textures. The game adds the rolling assemblies, cabin fittings, lights, exhaust, painted finish and contact shadows at runtime.

The workflow uses the [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) and the glTF material conventions in the [Blender export guide](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html). The [wheel opening topology tutorial](https://www.youtube.com/watch?v=A1W6jFOhOrQ) is a useful reference for future manual retopology.
