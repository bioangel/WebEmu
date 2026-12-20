# WebEmu

**WebEmu** 是一个在浏览器中运行 Sega Mega Drive（MD / Genesis）ROM 的网页模拟器，使用 **EmulatorJS + Genesis Plus GX（WASM）** 负责模拟器核心，使用 **Three.js** 构建 3D 街机舞台与实时画面呈现。

![WebEmu 全屏界面](docs/webemu-screenshot.png)

## 功能

- 本地加载 Mega Drive ROM，ROM 仅在浏览器中处理，不会上传到服务器
- EmulatorJS 4.2.3 + Genesis Plus GX WASM 核心，全部资源本地化
- Three.js 3D 舞台、实时纹理渲染、CRT 扫描线和自动旋转镜头
- 暂停 / 继续、重置、全屏、音量与本地存档
- 支持 6 键 Mega Drive 手柄映射与键盘操作
- 内置开源演示 ROM，可一键验证环境

## 默认键位

| 按键 | 功能 |
| --- | --- |
| `W / A / S / D` | 上 / 左 / 下 / 右 |
| `J / K / L` | A / B / C |
| `U / I / O` | X / Y / Z（6 键手柄） |
| `M` | Mode |
| `B` | Start |

## 本地运行

```powershell
npm install
npm run dev
```

打开 <http://127.0.0.1:5173/>，或在地址后添加 `?demo=1` 自动加载内置演示 ROM：

```text
http://127.0.0.1:5173/?demo=1
```

生产构建：

```powershell
npm run build
npm run preview
```

预览地址为 <http://127.0.0.1:4173/>。

## 项目结构

```text
src/                页面逻辑、Three.js 舞台与样式
public/vendor/      EmulatorJS 运行时、本地化文件与 Genesis Plus GX 核心
public/roms/        开源演示 ROM 及其许可证
docs/               README 截图与文档资源
index.html          Vite 页面入口
```

## 版权与许可

- 本项目不包含任何商业 ROM，请使用你合法拥有的 ROM 文件。
- 内置演示 ROM 来自 [AYTHER Homebrew](https://github.com/Ayther-Dev/AYTHER-Homebrew)，遵循 MIT 许可证，详见 `public/roms/AYTHER-LICENSE.txt`。
- EmulatorJS、Genesis Plus GX 及其他第三方组件的许可证保留在 `public/vendor/` 对应目录中。
