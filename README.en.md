# Starwhale Atlas

**[Explore the galaxy](https://shadow-hg.github.io/starwhale-atlas/)** · [Download source](https://github.com/shadow-hg/starwhale-atlas/archive/refs/heads/main.zip) · [中文](README.md)

> **Noncommercial use only · Attribution required**　[Read the license](LICENSE)

Wait on the pier for a whale made of starlight. Take a photograph as it passes over the lighthouse, then carry your print back to the easel by the house.

[![A star whale passes the island, surrounded by four small planets](docs/atlas.jpg)](https://shadow-hg.github.io/starwhale-atlas/)

Five small worlds rendered in real time with Three.js, WebGL 2 and TypeScript. Geometry, materials, particles and ambient sounds are generated in the browser. The site runs from static files with no backend or API keys. The interface is in Chinese.

## Take a trip

Drag to rotate, scroll or pinch to zoom, and select a planet to bring it closer. Click the central world or its title to interact. Use the left and right arrow keys to travel and Escape to step back.

| World | Try this |
| --- | --- |
| Tidehaven | Open the red mailbox to find four postcards. Select the fish icon to reach the pier. |
| Frostpeak | Frame the mountain pass, take a photograph and bring it home. |
| Prism City | Switch between text, image and sound signals. Follow the light through the prism. |
| Cloudpost | Print a leaf on the far bank. Look for the notch along its edge. |
| Astrarium | Rotate the telescope and follow the route it draws to another planet. |

| From the pier | On the mountain pass |
| --- | --- |
| ![The whale above the pier](docs/pier.jpg) | ![Cable cars over a glacial lake](docs/peaks.jpg) |

The camera captures the WebGL scene. Only the most recent photo lives in memory, and reloading the tab clears it. The GitHub icon at the top left opens the source repository in a new tab. The three controls in the top right change the lighting, sound and fullscreen mode. Reduced motion preferences pause some effects.

## License and attribution

Personal study, noncommercial creative work and teaching demos are welcome. Commercial use, including paid client work, business promotion and ad monetization, requires separate written permission from the rights holder.

Public sites must show the credit or keep it one action away from a visible credit or About control. Credit images, videos and articles in the work or its description. You may copy the following credit.

```text
Starwhale Atlas — © 2026 shadow-hg
https://github.com/shadow-hg/starwhale-atlas
```

Include the [full license](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.txt) with source and build distributions. Mark modified versions when publishing them. The build copies both notices into the distribution folder.

## Run locally

Use Git, npm, Node.js 22.22 or a compatible newer release and a browser with WebGL 2.

```sh
git clone https://github.com/shadow-hg/starwhale-atlas.git
cd starwhale-atlas
npm ci
npm run dev
```

Open the address Vite prints. Append `?demo=1` during development to preview meteor showers and idle camera motion sooner.

## Publish

Run `npm run build` to type-check and generate `dist/`, then `npm run preview` to serve it locally. Copy the contents of `dist/` to any static host. Assets use relative paths, so the site can live under a subdirectory.

To use GitHub Pages, fork the repository and clone your fork. Check `git remote get-url origin` before publishing. Run `npm ci` and `npm run deploy` to build and push the generated site to the dedicated `gh-pages` branch. In **Settings → Pages**, select **Deploy from a branch**, choose `gh-pages` and `/ (root)`, then save. Run `npm run deploy` again after future changes to publish them.

## Make it yours

Start with the [planet registry](src/space/index.ts), [landmarks and postcards](src/home.ts) and [per-world interactions](src/journey.ts). Planet indices also select terrain, satellite and flight behavior. Keep those indices aligned when replacing a scene. The [whale](src/cosmos/whale.ts) and [refraction shader](src/space/refraction.ts) are good entry points for rendering experiments.

## Test

```sh
npx playwright install chromium
npm test
```

Playwright starts its own local server on port 4179. Tests cover mouse and touch input, local navigation, the whale's path and refraction, camera controls and photography. Hardware acceleration is recommended.
