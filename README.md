# OpenPath

**OpenPath** is a local-first workspace launcher prototype for developers.（the current version is macOS-first ）
It helps you jump directly into the right project, terminal, editor, key entry points, and local environment.

**OpenPath** 是一个面向开发者的本地优先工作区启动器原型。（但当前版本优先支持macOS）
它不只是帮你“找到项目目录”，而是帮你直接进入下一步真正要去的位置：终端、编辑器、关键入口，以及本地运行环境。

---

## Screenshots / 截图

Place your screenshots in `assets/` under the repository root.
请将截图放在仓库根目录下的 `assets/` 文件夹中。

Recommended filenames / 推荐文件名：

- `assets/openpath-dashboard-overview.png`
- `assets/openpath-project-card.png`
- `assets/openpath-terminal-action.png`

After you add the files, GitHub will render them automatically.
截图文件放进去之后，GitHub 会自动显示。

### Dashboard Overview / 工作台总览

![OpenPath Dashboard](assets/openpath-dashboard-overview.png)

### Project Card / 项目卡片细节

![OpenPath Project Card](assets/openpath-project-card.png)

### Terminal Action / 终端动作示意

![OpenPath Terminal Action](assets/openpath-terminal-action.png)

---

## Why OpenPath / 为什么做 OpenPath

In everyday local development, finding the project folder is usually only the first step.
After that, you still need to:

- open the terminal in the correct path
- open the project in your editor
- find the right config, source, README, or test folder
- activate the local Python environment when needed

OpenPath is designed to reduce that friction and turn local project navigation into a launcher-style workflow.

在日常本地开发里，“找到项目”通常只是第一步。
找到之后，你往往还要继续：

- 在正确路径打开终端
- 在编辑器里打开项目
- 找到对应的配置文件、源码目录、README 或测试目录
- 在需要时激活本地 Python 环境

OpenPath 想解决的，就是这段重复、零散、但高频发生的切换成本，把“找项目”升级为“进入工作上下文”。

---

## What it does / 当前能力

OpenPath currently helps you:

- scan local workspace folders
- detect Python, Node, mixed, and general project folders
- open a project directly in Terminal
- open a project in Finder
- open a project in Visual Studio Code
- jump into key entry points such as README, config, src, tests, and root
- detect local `.venv / venv` environments
- surface Conda-based projects with a dedicated tag
- present local projects as launcher-style cards instead of plain file paths

OpenPath 当前已经可以：

- 扫描本地工作区目录
- 识别 Python、Node、混合型和普通文件夹项目
- 直接在 Terminal 中进入项目路径
- 在 Finder 中打开项目
- 在 Visual Studio Code 中打开项目
- 快速进入 README、配置文件、源码目录、测试目录和根目录等关键入口
- 检测本地 `.venv / venv` 虚拟环境
- 对带有 Conda 配置的项目显示专属标签
- 将本地项目整理成 launcher 风格的工作卡片，而不只是路径列表

---

## Current Status / 当前状态

- Early prototype / 早期原型
- Local-first / 本地优先
- macOS-first / 当前优先支持 macOS
- Browser-based local app / 当前为本地 Web 形态
- Desktop packaging can be explored later / 后续可演进为桌面端应用

---

## User Guide / 用户说明书

### 1. Who is this for / 适合谁

OpenPath is currently best suited for developers who:

- work with many local folders and repositories
- frequently switch between terminal, editor, config, and source folders
- use Python or Node projects in daily workflows
- want a faster launcher-style local navigation experience

OpenPath 当前最适合：

- 本地同时管理多个项目目录的开发者
- 经常在终端、编辑器、配置文件和源码目录之间切换的人
- 日常使用 Python 或 Node 项目的人
- 希望把本地导航变成启动器体验的用户

### 2. How to run locally / 如何本地运行

#### Option A: start with the helper script / 方式 A：使用启动脚本

```bash
bash start_openpath.sh
```

#### Option B: run the local server directly / 方式 B：直接启动本地服务

```bash
python3 server.py
```

Then open the app in your browser:
然后在浏览器中打开：

```text
http://127.0.0.1:5180
```

### 3. Core workflow / 核心使用流程

#### Step 1: Open the dashboard / 打开工作台

Launch the local service and open the browser page.
启动本地服务并打开浏览器页面。

#### Step 2: Let OpenPath scan your workspace / 让 OpenPath 扫描工作区

OpenPath scans configured local directories and organizes them into launcher cards.
OpenPath 会扫描本地目录，并将它们整理成启动卡片。

#### Step 3: Search and filter / 搜索与筛选

Use the search bar to locate projects by name, path, environment, or entry point.
使用顶部搜索栏按项目名、路径、环境或入口关键词检索。

#### Step 4: Launch the next action directly / 直接启动下一步动作

From a project card, you can:
在项目卡片里，你可以：

- open the project in Terminal
- open the project in Finder
- open the project in VS Code
- copy the project path
- jump to key entry points like README, config, src, tests, or root

- 在终端中进入项目目录
- 在 Finder 中打开项目
- 在 VS Code 中打开项目
- 复制项目路径
- 进入 README、配置、源码、测试或根目录等关键入口

### 4. Environment behavior / 环境识别说明

#### Local venv / 本地虚拟环境

If a project contains `.venv` or `venv`, OpenPath can surface local environment status and show the activation action.
如果项目目录中存在 `.venv` 或 `venv`，OpenPath 会识别本地虚拟环境，并展示激活动作。

#### Conda / Conda 配置

If a project contains files such as `environment.yml`, `environment.yaml`, `conda.yml`, or `conda.yaml`, OpenPath will surface a Conda tag.
如果项目目录中存在 `environment.yml`、`environment.yaml`、`conda.yml` 或 `conda.yaml`，OpenPath 会显示 Conda 标签。

### 5. Notes / 注意事项

- OpenPath currently targets macOS workflows.
- Some launcher actions rely on macOS apps such as Terminal, Finder, and Visual Studio Code.
- The current version is a local prototype and may continue to evolve quickly.

- OpenPath 当前主要面向 macOS 工作流。
- 部分动作依赖 macOS 的 Terminal、Finder 和 Visual Studio Code。
- 当前版本属于本地原型，后续可能会快速演进。

---

## Repository Structure / 仓库结构

```text
openpath/
├── README.md
├── index.html
├── styles.css
├── app.js
├── server.py
├── start_openpath.sh
├── stop_openpath.sh
└── openpath_schema_v2.sql
```

---

## Roadmap / 路线图

- improve environment detection and launcher relevance
- add smarter Conda workflows
- refine ranking, entry points, and project context
- explore desktop packaging with Tauri later

- 继续提升环境识别与 launcher 推荐逻辑
- 增强 Conda 工作流支持
- 优化项目排序、入口识别与上下文恢复体验
- 在后续阶段探索 Tauri 桌面端封装

---

## Feedback / 反馈

If you try OpenPath and have workflow ideas, bug reports, or launcher suggestions, feel free to open an issue.
如果你试用了 OpenPath，并且有工作流建议、问题反馈或功能想法，欢迎提交 issue。
