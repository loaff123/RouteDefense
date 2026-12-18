# Route Defense · 网络安全攻防战 · 汐域

**[Play free on itch.io · 免费游玩](https://roguevariable.itch.io/route-defense)**　·　[English](#english)　·　[简体中文](#简体中文)　·　[Player guide · 中文操作手册](游玩说明.md)

Close a gate to send traffic through your firing line. Some enemies will take the detour. Others will tear the gate down.

Route Defense is a single-player 3D tower defense game for desktop browsers. **The game UI is in Simplified Chinese.** The walkthrough below includes the labels you’ll see on screen.

![Wave 16 in the Air Gap · 气隙深层第 16 波，蛰影锁死运维环](docs/battle.png)

## English

Open [itch.io](https://roguevariable.itch.io/route-defense) and click **Run game**. Use a desktop browser with WebGL 2, a mouse and a keyboard. Chrome is recommended.

### Try closing one gate

1. Select **分段内网** (Segmented Intranet), then **接入战场** (Enter battle). Click **标出建议位置** to highlight suggested placements.
2. Drag a **网闸** (gate) to **E6** on the western boundary. The solid line shows the current route and the dashed line shows the proposed detour. At one tile per second, the estimate from entrance A to the core rises from **15 to 23 seconds**. Press **Enter** to confirm.
3. Place an **拦截器** (interceptor) at **D4** facing northeast. Put a **沙箱** (sandbox) at **F4** and another at **L4**. Click **开始波次** to start the wave.

How much firepower is eight extra seconds worth? When the gate falls, enemies already on the move can reroute. Every entrance and every ground unit must always have a path to the core.

All three maps are open from the start. Across 45 waves, you face 万傀, 蜃楼 and 蛰影 in turn. Spend computing power and intel on six defenses and three emergency items. The three demos on the home screen run on the same combat system as the game.

### Controls

| Input | Action |
| --- | --- |
| Drag an item, or press **1–9** and click a tile | Preview a placement, then press **Enter** to confirm |
| **R** / **Shift + R** | Rotate an interceptor 45° in either direction |
| Click an enemy / tower | Inspect its path / upgrade, remove or use its ability with **Q** |
| Middle drag / **Shift** + middle drag / scroll / **F** | Orbit / pan / zoom / reset the camera |
| **Enter** / **Space** / **V** | Start a wave / pause and build / cycle through 1×, 2× and 3× speed |
| **G** / **L** / **H** / **M** | Air routes / network labels / handbook / mute |
| Right-click or **Esc** | Cancel selection. With nothing selected, **Esc** opens the battle menu. |

The browser stores settings and best scores locally for each site address. Changing ports may give you a different record. Refreshing ends the current battle.

### Run locally or build a web package

Extract the project and install Node.js (tested with v22.19.0). On Windows, double-click `启动塔防.cmd`. Alternatively, run `node server.mjs --no-open` at the project root and open the local address printed in the terminal. No npm packages are required. Use HTTP because browsers block module loading from local HTML files.

Run these commands in Windows PowerShell to build a standalone static site and ZIP archive. Each build uses a separate directory.

```powershell
$out = node tools/build-web.mjs
tar.exe -a -c -f "$out.zip" -C $out index.html style.css assets src vendor THIRD_PARTY_NOTICES.txt
```

On itch.io, upload the ZIP as an HTML game and select in-browser play with click-to-launch fullscreen. You can also serve the output directory on a static host. All assets use relative paths.

### Source guide

| Files | Purpose |
| --- | --- |
| `src/net.mjs` | Maps, weighted paths and connectivity checks |
| `src/game.mjs`, `src/waves.mjs`, `src/catalog.mjs` | 60 Hz combat simulation, enemy behavior, waves and stats |
| `src/scene.mjs`, `src/machines.mjs`, `src/terrain.mjs` | 3D rendering, units and terrain |
| `src/main.mjs`, `src/director.mjs`, `src/audio.mjs` | Input, demos, frame export and Web Audio |

### Credits

Created with OpenAI Codex from the *Dynamic Routing Tower Defense* brief (《动态路由塔防》) in Wendystar0628’s AI-All-Round-Bench. The game simulates a fictional board, builds its 3D models in code and synthesizes sound in the browser. It runs without an AI service.

The project uses Three.js r180. See the [third-party notices](THIRD_PARTY_NOTICES.txt) and [Three.js license](vendor/THREE-LICENSE.txt).

## 简体中文

**[在 itch.io 免费游玩](https://roguevariable.itch.io/route-defense)**　·　[中文操作手册](游玩说明.md)

关上一扇网闸，让敌人绕进你的火力网。有些敌人会绕行，有些会直接把网闸打穿。这是一款桌面浏览器单人三维塔防游戏，界面为简体中文。

### 先试试关掉一扇网闸

选择「分段内网」，点「接入战场」。把网闸拖到西边界 E6，比较实线与虚线。按每秒一格估算，A 路到核心的时间会从 15 秒增加到 23 秒。按 Enter 确认，再把拦截器放在 D4，朝向东北。

这多出来的 8 秒值得花多少火力去守？网闸被打穿时，在途敌人也会重新选路。每个入口和每个在途地面单位都必须保留通路。

- 三个战区共 45 波，依次面对万傀、蜃楼和蛰影。三张图均可直接进入。
- 在六类防御设施和三种应急道具之间分配算力与情报。空格暂停布防，V 变速，H 打开手册。
- 首页有三段由实际战斗系统驱动的演示。设置和最佳战绩保存在浏览器本地，刷新会结束当前对局。

### 运行与打包

推荐使用支持 WebGL 2 的桌面 Chrome，配合鼠标与键盘。在线版点击 **Run game** 即可，无需安装。

本地版需要 Node.js，已在 v22.19.0 测试。Windows 双击 `启动塔防.cmd`，或在项目根目录运行 `node server.mjs --no-open`，用浏览器打开终端显示的本机地址。无需安装 npm 包。直接用文件协议打开 HTML 会阻止模块加载。

在 Windows PowerShell 中生成独立静态网页包，每次构建使用单独目录。

```powershell
$out = node tools/build-web.mjs
tar.exe -a -c -f "$out.zip" -C $out index.html style.css assets src vendor THIRD_PARTY_NOTICES.txt
```

将 ZIP 作为 HTML 游戏上传，选择浏览器内运行和点击全屏启动。也可直接将输出目录部署到静态站点。所有资源使用相对路径。

### 源码导航

| 文件 | 内容 |
|---|---|
| `src/net.mjs` | 地图、带权路径和连通性检查 |
| `src/game.mjs`、`src/waves.mjs`、`src/catalog.mjs` | 60 Hz 战斗模拟、敌人行为、波次和数值 |
| `src/scene.mjs`、`src/machines.mjs`、`src/terrain.mjs` | 三维渲染、单位与战场 |
| `src/main.mjs`、`src/director.mjs`、`src/audio.mjs` | 输入、演示、逐帧导出与 Web Audio |

### 制作与来源

本作使用 OpenAI Codex 制作。三维造型由代码构建，声音在浏览器中合成。游戏只模拟虚构棋盘上的攻防，无需 AI 服务。

设计题目《动态路由塔防》来自 Wendystar0628 的 AI-All-Round-Bench。使用 Three.js r180。相关许可见 [第三方声明](THIRD_PARTY_NOTICES.txt) 和 [Three.js 许可](vendor/THREE-LICENSE.txt)。
