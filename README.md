# OpenPath

**OpenPath** is a local-first workspace launcher prototype for developers.  
Instead of only helping you find a project folder, it helps you jump directly into the right place: terminal, editor, key entry points, and local environment.

**OpenPath** 是一个面向开发者的本地优先工作区启动器原型。  
它不只是帮你“找到项目目录”，而是帮你直接进入下一步真正要去的位置：终端、编辑器、关键入口，以及本地运行环境。

---
![demo](assets/openpath-dashboard-overview.png)
## Why OpenPath / 为什么做 OpenPath

In everyday local development, “finding the project” is usually only the first step.  
After that, you still need to:

- open the terminal in the correct path
- open the project in your editor
- locate the right config, source, README, or test folder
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

## What it does / 它现在能做什么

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

## Current product direction / 当前产品方向

OpenPath is not trying to be a file manager.  
It is being shaped as a **local workspace launcher** for developer workflows.

The goal is simple:

> Don’t just find the project.  
> Jump directly into where the work should continue.

OpenPath 不是想做另一个文件管理器。  
它当前更明确的方向是：**面向开发者工作流的本地工作区启动器**。

它想解决的问题可以概括成一句话：

> 不只是找到项目，  
> 而是直接进入接下来真正要继续工作的地方。

---

## Current status / 当前状态

- Early prototype / 早期原型
- Local-first / 本地优先
- macOS-first / 当前优先支持 macOS
- Browser-based local app / 当前为本地 Web 形态
- Desktop packaging is possible later / 后续可演进为桌面端应用

---

## Best fit / 适合谁

OpenPath is currently best suited for:

- developers working with many local folders and repos
- Python / Node / tooling-heavy workflows
- people who frequently jump between terminal, editor, config, and source folders
- users who want a more structured local project launcher experience

OpenPath 当前最适合：

- 本地同时管理多个项目目录的开发者
- Python / Node / 工具链型工作流
- 经常在终端、编辑器、配置文件和源码目录之间切换的人
- 希望把本地项目入口整理成更清晰启动器体验的用户

---

## Vision / 愿景

OpenPath starts from a very practical question:

**What if local project navigation felt more like launching work, not browsing folders?**

That is the core idea behind OpenPath.

OpenPath 的出发点其实很朴素：

**如果本地项目导航，不再像“翻文件夹”，而更像“启动工作”，会怎么样？**

这就是 OpenPath 想持续打磨的核心体验。
