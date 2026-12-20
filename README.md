<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/logo-light.svg">
    <img alt="WebEmu" src="docs/logo-light.svg" width="440">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/bioangel/WebEmu/blob/main/package.json"><img src="https://img.shields.io/badge/version-1.0.0-4dd8ff?style=flat-square" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e?style=flat-square" alt="License"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%5E20.19%20%7C%20%3E%3D22.12-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js"></a>
  <a href="https://github.com/bioangel/WebEmu/stargazers"><img src="https://img.shields.io/github/stars/bioangel/WebEmu?style=flat-square&logo=github" alt="GitHub stars"></a>
  <a href="https://github.com/bioangel/WebEmu/network/members"><img src="https://img.shields.io/github/forks/bioangel/WebEmu?style=flat-square&logo=github" alt="GitHub forks"></a>
  <a href="https://github.com/bioangel/WebEmu/issues"><img src="https://img.shields.io/github/issues/bioangel/WebEmu?style=flat-square" alt="GitHub issues"></a>
</p>

<p align="center"><b>把 Sega Mega Drive 装进浏览器，让经典游戏在 3D 舞台上重新发光。</b></p>

<p align="center">本地加载 ROM · WASM 核心 · Three.js 实时舞台 · 无需安装</p>

<p align="center">
  <a href="#-快速开始"><b>快速开始</b></a> ·
  <a href="#-功能特性"><b>功能特性</b></a> ·
  <a href="#-默认键位"><b>默认键位</b></a> ·
  <a href="#-工作原理"><b>工作原理</b></a> ·
  <a href="#-常见问题"><b>常见问题</b></a>
</p>

<p align="center">
  <a href="docs/webemu-screenshot.png"><img src="docs/webemu-screenshot.png" width="900" alt="WebEmu 全屏界面：Three.js 3D 舞台中的 Mega Drive 游戏画面"></a>
</p>

**WebEmu** 是一个开源、零安装的浏览器 Sega Mega Drive（MD / Genesis）模拟器。它把 [EmulatorJS](https://github.com/EmulatorJS/EmulatorJS) 与 Genesis Plus GX WASM 核心封装进现代化的网页界面，并用 Three.js 构建实时 3D 舞台、CRT 扫描线和可旋转镜头。

你只需要选择本地 ROM 文件，WebEmu 就会在浏览器内完成加载、渲染与输入处理。ROM 不会上传到服务器，项目也不包含任何商业游戏。

## ✨ 功能特性

| 特性 | 说明 |
| --- | --- |
| 🎮 **即开即玩** | 选择 `.md` / `.gen` / `.bin` / `.smd` 等本地 ROM 即可开始，无需后端或安装插件 |
| 🧩 **本地 WASM 核心** | 内置 EmulatorJS 4.2.3 与 Genesis Plus GX 核心，不依赖外部 CDN |
| 🖥️ **Three.js 舞台** | 模拟器画面实时映射到 3D 舞台平面，支持 CRT 扫描线、强度和自动旋转镜头 |
| 🕹️ **完整输入支持** | 支持 3 键 / 6 键 Mega Drive 手柄映射、键盘操作和浏览器 Gamepad API |
| 💾 **本地存档** | 暂停 / 继续、重置、全屏、音量控制与即时存档 |
| 🔒 **隐私优先** | ROM 只在本机浏览器中处理，不上传、不缓存到服务器 |
| 🧪 **内置演示 ROM** | 自带开源 AYTHER Homebrew 演示 ROM，一键验证环境 |

## 🚀 快速开始

需要 [Node.js](https://nodejs.org) `^20.19.0` 或 `>=22.12.0`（推荐 Node.js 22）。

```bash
git clone https://github.com/bioangel/WebEmu.git
cd WebEmu
npm install
npm run dev
```

打开 <http://127.0.0.1:5173/>，点击「选择 ROM 文件」加载你合法拥有的 Mega Drive ROM。

想直接体验？在地址后添加 `?demo=1` 自动加载内置开源演示 ROM：

```text
http://127.0.0.1:5173/?demo=1
```

生产构建：

```bash
npm run build
npm run preview
```

预览地址为 <http://127.0.0.1:4173/>。

## 🎮 默认键位

| 按键 | 功能 |
| --- | --- |
| `W / A / S / D` | 上 / 左 / 下 / 右 |
| `J / K / L` | A / B / C |
| `U / I / O` | X / Y / Z（6 键手柄） |
| `M` | Mode |
| `B` | Start |

点击游戏画面获取键盘焦点；也可以右键游戏画面，在 EmulatorJS 菜单中重新映射按键和调整音量。

## 🧠 工作原理

```text
本地 Mega Drive ROM
        │
        ▼
EmulatorJS + Genesis Plus GX (WASM)
        │  实时画面
        ▼
Three.js 纹理 / CRT Shader / 3D 舞台
        │
        ▼
浏览器中的 WebEmu 界面
```

WebEmu 只负责呈现与交互，模拟本身由 Genesis Plus GX WASM 完成；Three.js 负责把模拟器 Canvas 转换为舞台纹理，并叠加 3D 边框、灯光和可选 CRT 效果。

## 📁 项目结构

```text
src/                页面逻辑、Three.js 舞台与样式
public/vendor/      EmulatorJS 运行时、本地化文件与 Genesis Plus GX 核心
public/roms/        开源演示 ROM 及其许可证
docs/               README 截图、Logo 与文档资源
index.html          Vite 页面入口
```

## ❓ 常见问题

<details>
<summary><b>WebEmu 会上传我的 ROM 吗？</b></summary>
<br>
不会。ROM 文件通过浏览器本地读取，模拟器核心和页面资源均在本地运行，不会发送到服务器。
</details>

<details>
<summary><b>为什么第一次加载需要几秒钟？</b></summary>
<br>
浏览器需要下载并解压本地 WASM 核心，并初始化音频与 WebGL 上下文。首次加载完成后，后续启动会更快。
</details>

<details>
<summary><b>支持哪些 ROM 格式？</b></summary>
<br>
支持 <code>.md</code>、<code>.gen</code>、<code>.bin</code>、<code>.smd</code>、<code>.mds</code>、<code>.68k</code>、<code>.sms</code>、<code>.gg</code>、<code>.sg</code>、<code>.sgd</code>、<code>.zip</code> 和 <code>.7z</code>。
</details>

<details>
<summary><b>可以修改默认键位吗？</b></summary>
<br>
可以。运行游戏后右键点击游戏画面，打开 EmulatorJS 控制设置即可重新映射按键。
</details>

<details>
<summary><b>支持手机或触屏设备吗？</b></summary>
<br>
支持。EmulatorJS 会在触屏设备上启用虚拟手柄，Three.js 舞台也会自适应窗口尺寸。
</details>

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request！贡献前请先阅读 [`AGENTS.md`](AGENTS.md)，并确保：

- 使用 `npm run build` 验证构建通过
- 不提交商业 ROM 或受版权保护的游戏资源
- 保留 EmulatorJS、Genesis Plus GX 及演示 ROM 的许可证文件
- 描述清晰说明改动内容、验证步骤和浏览器环境

## 📄 许可证

- 本项目代码遵循 MIT 许可证。
- 内置演示 ROM 来自 [AYTHER Homebrew](https://github.com/Ayther-Dev/AYTHER-Homebrew)，遵循 MIT 许可证，详见 [`public/roms/AYTHER-LICENSE.txt`](public/roms/AYTHER-LICENSE.txt)。
- EmulatorJS、Genesis Plus GX 及其他第三方组件的许可证保留在 `public/vendor/` 对应目录中。

<p align="center">
  <sub>Built with ❤️ for retro gaming · Powered by EmulatorJS, Genesis Plus GX and Three.js</sub>
</p>


