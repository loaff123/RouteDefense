# Route Defense

**English** · [简体中文](README.zh-CN.md)

**[Play free on itch.io](https://roguevariable.itch.io/route-defense)**　·　[Player guide (in Chinese)](游玩说明.md)

Close a gate to send traffic through your firing line. Some enemies will take the detour. Others will tear the gate down.

Route Defense is a single-player 3D tower defense game for desktop browsers. **The game UI is in Simplified Chinese.** The walkthrough below includes the labels you’ll see on screen.

![Wave 16 in the Air Gap](docs/battle.png)

Open [itch.io](https://roguevariable.itch.io/route-defense) and click **Run game**. Use a desktop browser with WebGL 2, a mouse and a keyboard. Chrome is recommended.

## Try closing one gate

1. Select **分段内网** (Segmented Intranet), then **接入战场** (Enter battle). Click **标出建议位置** to highlight suggested placements.
2. Drag a **网闸** (gate) to **E6** on the western boundary. The solid line shows the current route and the dashed line shows the proposed detour. At one tile per second, the estimate from entrance A to the core rises from **15 to 23 seconds**. Press **Enter** to confirm.
3. Place an **拦截器** (interceptor) at **D4** facing northeast. Put a **沙箱** (sandbox) at **F4** and another at **L4**. Click **开始波次** to start the wave.

How much firepower is eight extra seconds worth? When the gate falls, enemies already on the move can reroute. Every entrance and every ground unit must always have a path to the core.

All three maps are open from the start. Across 45 waves, you face 万傀, 蜃楼 and 蛰影 in turn. Spend computing power and intel on six defenses and three emergency items. The three demos on the home screen run on the same combat system as the game.

## Controls

| Input | Action |
| --- | --- |
| Drag an item, or press **1–9** and click a tile | Preview a placement, then press **Enter** to confirm |
| **R** / **Shift + R** | Rotate an interceptor 45° in either direction |
| Click an enemy | Inspect its path |
| Click a tower | Upgrade it, remove it or press **Q** to use its ability |
| Middle drag / **Shift** + middle drag / scroll / **F** | Orbit / pan / zoom / reset the camera |
| **Enter** / **Space** / **V** | Start a wave / pause and build / cycle through 1×, 2× and 3× speed |
| **G** / **L** / **H** / **M** | Air routes / network labels / handbook / mute |
| Right-click or **Esc** | Cancel selection. With nothing selected, **Esc** opens the battle menu. |

The browser stores settings and best scores locally for each site address. Changing ports may give you a different record. Refreshing ends the current battle.

## Run locally or build a web package

Extract the project and install Node.js (tested with v22.19.0). On Windows, double-click `启动塔防.cmd`. Alternatively, run `node server.mjs --no-open` at the project root and open the local address printed in the terminal. No npm packages are required. Use HTTP because browsers block module loading from local HTML files.

Run these commands in Windows PowerShell to build a standalone static site and ZIP archive. Each build uses a separate directory.

```powershell
$out = node tools/build-web.mjs
tar.exe -a -c -f "$out.zip" -C $out index.html style.css assets src vendor THIRD_PARTY_NOTICES.txt
```

On itch.io, upload the ZIP as an HTML game and select in-browser play with click-to-launch fullscreen. You can also serve the output directory on a static host. All assets use relative paths.

## Source guide

| Files | Purpose |
| --- | --- |
| `src/net.mjs` | Maps, weighted paths and connectivity checks |
| `src/game.mjs`, `src/waves.mjs`, `src/catalog.mjs` | 60 Hz combat simulation, enemy behavior, waves and stats |
| `src/scene.mjs`, `src/machines.mjs`, `src/terrain.mjs` | 3D rendering, units and terrain |
| `src/main.mjs`, `src/director.mjs`, `src/audio.mjs` | Input, demos, frame export and Web Audio |

## Credits

Created with OpenAI Codex from the *Dynamic Routing Tower Defense* brief (《动态路由塔防》) in Wendystar0628’s AI-All-Round-Bench. The game simulates a fictional board, builds its 3D models in code and synthesizes sound in the browser. It runs without an AI service.

The project uses Three.js r180. See the [third-party notices](THIRD_PARTY_NOTICES.txt) and [Three.js license](vendor/THREE-LICENSE.txt).
