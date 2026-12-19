# 网络安全攻防战 · 汐域

[English](README.md) · **简体中文**

**[在 GitHub Pages 用中文游玩](https://loaff123.github.io/RouteDefense/?lang=zh)** · [英文版](https://loaff123.github.io/RouteDefense/) · [在 itch.io 免费游玩](https://roguevariable.itch.io/route-defense) · [中文操作手册](游玩说明.md)

关上一扇网闸，让敌人绕进你的火力网。有些敌人会绕行，有些会直接把网闸打穿。这是一款桌面浏览器单人三维塔防游戏。默认界面为英文，点击上方的「中文」或「English」即可切换语言，当前战局会保留。

![气隙深层第 16 波，蛰影锁死运维环](docs/battle.png)

## 先试试关掉一扇网闸

1. 选择「分段内网」，点「接入战场」，再点「标出建议位置」。
2. 把网闸拖到西边界 **E6**。实线是当前路线，虚线是预计路线。按每秒一格估算，A 路到核心的时间会从 **15 秒增加到 23 秒**。按 **Enter** 确认。
3. 把拦截器放在 **D4**，朝向东北，再在 **F4** 和 **L4** 各放一个沙箱。点「开始波次」。

这多出来的 8 秒值得花多少火力去守？网闸被打穿时，在途敌人也会重新选路。每个入口和每个在途地面单位都必须保留通路。

- 三个战区共 45 波，依次面对万傀、蜃楼和蛰影。三张图均可直接进入。
- 在六类防御设施和三种应急道具之间分配算力与情报。空格暂停布防，V 变速，H 打开手册。
- 首页有三段由实际战斗系统驱动的演示。设置和最佳战绩按站点地址保存在浏览器本地。端口变化时可能看不到上次记录，刷新会结束当前对局。

## 操作

| 输入 | 操作 |
| --- | --- |
| 拖放，或按 **1–9** 后点选地块 | 预览部署位置，按 **Enter** 确认 |
| **R** / **Shift + R** | 朝两个方向旋转拦截器，每次 45° |
| 点击敌人 | 查看路径 |
| 点击防御塔 | 升级、撤下，或按 **Q** 使用技能 |
| 中键拖动 / **Shift** + 中键拖动 / 滚轮 / **F** | 环绕 / 平移 / 缩放 / 复位镜头 |
| **Enter** / **空格** / **V** | 开波 / 暂停布防 / 切换 1、2、3 倍速 |
| **G** / **L** / **H** / **M** | 空中航线 / 网段标注 / 手册 / 静音 |
| 右键或 **Esc** | 取消选择。无选择时按 **Esc** 打开战斗菜单。 |

## 运行与打包

推荐使用支持 WebGL 2 的桌面 Chrome，配合鼠标与键盘。在线版点击 **Run game** 即可，无需安装。

本地版需要 Node.js，已在 v22.19.0 测试。Windows 双击 `启动塔防.cmd`，或在项目根目录运行 `node server.mjs --no-open`，用浏览器打开终端显示的本机地址。无需安装 npm 包。直接用文件协议打开 HTML 会阻止模块加载。

在 Windows PowerShell 中生成独立静态网页包，每次构建使用单独目录。

```powershell
$out = node tools/build-web.mjs
tar.exe -a -c -f "$out.zip" -C $out index.html style.css assets src vendor THIRD_PARTY_NOTICES.txt
```

将 ZIP 作为 HTML 游戏上传，选择浏览器内运行和点击全屏启动。也可直接将输出目录部署到静态站点。所有资源使用相对路径。

## 源码导航

| 文件 | 内容 |
|---|---|
| `src/net.mjs` | 地图、带权路径和连通性检查 |
| `src/game.mjs`、`src/waves.mjs`、`src/catalog.mjs` | 60 Hz 战斗模拟、敌人行为、波次和数值 |
| `src/scene.mjs`、`src/machines.mjs`、`src/terrain.mjs` | 三维渲染、单位与战场 |
| `src/main.mjs`、`src/director.mjs`、`src/audio.mjs` | 输入、演示、逐帧导出与 Web Audio |

## 制作与来源

三维造型由代码构建，声音在浏览器中合成。游戏只模拟虚构棋盘上的攻防。

[《动态路由塔防》](https://github.com/Wendystar0628/AI-All-Round-Bench)出自 Wendystar0628 的题集。使用 Three.js r180。相关许可见 [第三方声明](THIRD_PARTY_NOTICES.txt) 和 [Three.js 许可](vendor/THREE-LICENSE.txt)。
