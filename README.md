# Retro 3D Raycaster Engine

A zero-dependency, from-scratch **2D-to-3D raycasting engine** built in vanilla JavaScript (ES modules) and HTML5 Canvas—inspired by early 1990s classics like *Wolfenstein 3D* and *Doom*.

## Features

- **DDA Grid Raycasting:** Fast Digital Differential Analysis stepping with fisheye correction.
- **Procedural Textures:** Runtime-generated 64×64 RGBA wall textures (slate brick, amber panels, teal vents, violet circuits) with North/South shading and distance fog.
- **Depth-Sorted Billboards:** 2D sprites (bobbing energy orbs, cylindrical pillars, lamps) occluded by a 1D z-buffer.
- **Live Minimap Overlay:** Toggleable top-down map with sampled ray fan and sprite markers.
- **Responsive + Mobile Controls:** Dynamic viewport scaling, desktop pointer-lock mouse look, and touch thumbstick + drag-to-turn support.

## Project Structure

```text
├── index.html
└── src/
    ├── main.js        # Loop, resize handling, keyboard/pointer/touch input
    ├── map.js         # 2D grid map, spawn point, tile/collision queries
    ├── player.js      # Analog/digital movement, yaw, sliding collision
    ├── raycaster.js   # DDA ray marching + UV wallX calculation
    ├── textures.js    # Procedural wall & sprite RGBA generators
    ├── sprites.js     # Entity definitions + animation updates
    └── renderer.js    # ImageData framebuffer, z-buffer sprites, minimap
```

## Run Locally

Because it uses ES modules, serve the folder over HTTP:

```powershell
py -m http.server 8080
```

Then open `http://localhost:8080/`.

## Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| **Move / Strafe** | `W` `A` `S` `D` / `↑` `↓` | Left virtual thumbstick |
| **Turn** | `←` `→` or click canvas for mouse look | Drag right side of screen |
| **Toggle Minimap** | `M` | `Map` button |
| **Toggle Ray Fan** | `R` | `Rays` button |
| **Toggle Textures** | `T` | `Tex` button |

## License

MIT — see [LICENSE](LICENSE).