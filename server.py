from __future__ import annotations

import json
import shlex
import subprocess
from datetime import datetime
from pathlib import Path
from typing import Iterable

from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
HISTORY_FILE = Path.home() / ".path_navigator_history"

SCAN_ROOTS = [
    Path.home() / "Documents" / "PASCO Capstone Files",
    Path.home() / "Documents",
    Path.home() / "Desktop",
    Path.home() / "Downloads",
]

PROJECT_MARKERS = {
    "node": ["package.json"],
    "python": ["requirements.txt", "pyproject.toml", ".venv", "venv"],
}

ENTRY_POINT_CANDIDATES = {
    "readme": ["README.md", "readme.md"],
    "config": [".env", ".env.local", "pyproject.toml", "package.json", "requirements.txt", "config.json", "config.yaml", "config.yml"],
    "src": ["src", "app"],
    "tests": ["tests", "test", "__tests__"],
    "logs": ["logs", "log"],
}

CONDA_MARKERS = ["environment.yml", "environment.yaml", "conda.yml", "conda.yaml"]

app = Flask(__name__, static_folder=str(BASE_DIR), static_url_path="")


def simplify_path(path: Path) -> str:
    try:
        return str(path).replace(str(Path.home()), "~", 1)
    except Exception:
        return str(path)


def read_history_paths() -> list[Path]:
    if not HISTORY_FILE.exists():
        return []

    try:
        raw = json.loads(HISTORY_FILE.read_text())
    except Exception:
        return []

    paths: list[Path] = []
    for item in raw:
        path = Path(item).expanduser()
        if path.exists():
            paths.append(path)
    return paths[:20]


def detect_tags(path: Path) -> list[str]:
    tags: list[str] = []

    if path.is_dir():
        for tag, markers in PROJECT_MARKERS.items():
            if any((path / marker).exists() for marker in markers):
                tags.append(tag)

    if path in read_history_paths():
        tags.append("recent")

    pasco_root = Path.home() / "Documents" / "PASCO Capstone Files"
    if path == pasco_root:
        tags.append("favorite")

    if not tags:
        tags.append("folder")

    return sorted(set(tags))


def detect_environment_label(path: Path, tags: Iterable[str]) -> str:
    tag_set = set(tags)
    if "node" in tag_set and "python" in tag_set:
        return "Node + Python Workspace"
    if "node" in tag_set:
        return "Node Project"
    if "python" in tag_set:
        if (path / ".venv").exists() or (path / "venv").exists():
            return "Python Project · Local venv"
        if any((path / marker).exists() for marker in CONDA_MARKERS):
            return "Python Project · Conda config"
        return "Python Project"
    return "General Folder"


def detect_conda_project(path: Path) -> bool:
    return any((path / marker).exists() for marker in CONDA_MARKERS)


def modified_label(path: Path) -> str:
    try:
        modified = datetime.fromtimestamp(path.stat().st_mtime)
        delta = datetime.now() - modified
        seconds = int(delta.total_seconds())
        if seconds < 60:
            return "刚刚"
        if seconds < 3600:
            return f"{seconds // 60} 分钟前"
        if seconds < 86400:
            return f"{seconds // 3600} 小时前"
        if seconds < 86400 * 7:
            return f"{seconds // 86400} 天前"
        return modified.strftime("%Y-%m-%d")
    except Exception:
        return "未知"


def detect_entry_points(path: Path) -> list[dict]:
    entry_points: list[dict] = []

    for entry_type, candidates in ENTRY_POINT_CANDIDATES.items():
        for candidate in candidates:
            candidate_path = path / candidate
            if candidate_path.exists():
                entry_points.append(
                    {
                        "label": candidate_path.name if entry_type not in {"src", "tests", "logs"} else entry_type.capitalize(),
                        "type": entry_type,
                        "path": str(candidate_path),
                        "display_path": simplify_path(candidate_path),
                        "is_dir": candidate_path.is_dir(),
                    }
                )
                break

    if not any(item["type"] == "readme" for item in entry_points):
        entry_points.insert(
            0,
            {
                "label": "Root",
                "type": "root",
                "path": str(path),
                "display_path": simplify_path(path),
                "is_dir": True,
            },
        )

    return entry_points[:4]


def detect_activation_command(path: Path) -> str | None:
    dot_venv_activate = path / ".venv" / "bin" / "activate"
    venv_activate = path / "venv" / "bin" / "activate"

    if dot_venv_activate.exists():
        return f"source {shlex.quote(str(dot_venv_activate))}"
    if venv_activate.exists():
        return f"source {shlex.quote(str(venv_activate))}"
    return None


def score_path(path: Path, tags: list[str]) -> tuple[int, float]:
    score = 0
    if "favorite" in tags:
        score += 5
    if "recent" in tags:
        score += 4
    if "node" in tags or "python" in tags:
        score += 3
    return score, path.stat().st_mtime


def discover_projects() -> list[dict]:
    candidates: dict[str, dict] = {}
    history_paths = read_history_paths()

    for root in SCAN_ROOTS:
        if not root.exists():
            continue

        # include root itself if meaningful
        root_tags = detect_tags(root)
        if any(tag in root_tags for tag in ["node", "python", "favorite", "recent"]):
            candidates[str(root)] = {
                "name": root.name or str(root),
                "path": str(root),
                "display_path": simplify_path(root),
                "tags": root_tags,
                "env": detect_environment_label(root, root_tags),
                "updated": modified_label(root),
            }

        try:
            children = list(root.iterdir())
        except Exception:
            continue

        for child in children:
            if child.name.startswith("."):
                continue

            if child.is_dir():
                tags = detect_tags(child)
                is_project_like = any(tag in tags for tag in ["node", "python", "favorite", "recent"])
                if not is_project_like:
                    continue

                candidates[str(child)] = {
                    "name": child.name,
                    "path": str(child),
                    "display_path": simplify_path(child),
                    "tags": tags,
                    "type": "python" if "python" in tags and "node" not in tags else "node" if "node" in tags and "python" not in tags else "mixed" if "node" in tags and "python" in tags else "folder",
                    "entryPoints": detect_entry_points(child),
                    "activationCommand": detect_activation_command(child),
                    "hasLocalVenv": detect_activation_command(child) is not None,
                    "hasConda": detect_conda_project(child),
                    "env": detect_environment_label(child, tags),
                    "updated": modified_label(child),
                }

    for item in history_paths:
        tags = detect_tags(item)
        candidates[str(item)] = {
            "name": item.name or str(item),
            "path": str(item),
            "display_path": simplify_path(item),
            "tags": tags,
            "type": "python" if "python" in tags and "node" not in tags else "node" if "node" in tags and "python" not in tags else "mixed" if "node" in tags and "python" in tags else "folder",
            "entryPoints": detect_entry_points(item) if item.is_dir() else [],
            "activationCommand": detect_activation_command(item) if item.is_dir() else None,
            "hasLocalVenv": detect_activation_command(item) is not None if item.is_dir() else False,
            "hasConda": detect_conda_project(item) if item.is_dir() else False,
            "env": detect_environment_label(item, tags),
            "updated": modified_label(item),
        }

    projects = list(candidates.values())
    projects.sort(key=lambda item: score_path(Path(item["path"]), item["tags"]), reverse=True)
    return projects[:36]


@app.get("/")
def index():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/api/projects")
def api_projects():
    projects = discover_projects()
    stats = {
        "total": len(projects),
        "node": sum("node" in project["tags"] for project in projects),
        "python": sum("python" in project["tags"] for project in projects),
        "recent": sum("recent" in project["tags"] for project in projects),
    }
    roots = [simplify_path(path) for path in SCAN_ROOTS if path.exists()]
    return jsonify({"projects": projects, "stats": stats, "roots": roots})


@app.post("/api/open/finder")
def api_open_finder():
    payload = request.get_json(silent=True) or {}
    path = Path(payload.get("path", "")).expanduser()
    if not path.exists():
        return jsonify({"ok": False, "error": "路径不存在"}), 404

    subprocess.run(["open", str(path)], check=True)
    return jsonify({"ok": True})


@app.post("/api/open/terminal")
def api_open_terminal():
    payload = request.get_json(silent=True) or {}
    path = Path(payload.get("path", "")).expanduser()
    if not path.exists():
        return jsonify({"ok": False, "error": "路径不存在"}), 404

    target = shlex.quote(str(path))
    applescript = f'''
    tell application "Terminal"
        activate
        do script "cd {target} && clear && ls -la"
    end tell
    '''
    subprocess.run(["osascript", "-e", applescript], check=True)
    return jsonify({"ok": True})


@app.post("/api/open/activate-env")
def api_open_activate_env():
    payload = request.get_json(silent=True) or {}
    path = Path(payload.get("path", "")).expanduser()
    if not path.exists() or not path.is_dir():
        return jsonify({"ok": False, "error": "项目路径不存在"}), 404

    activation_command = detect_activation_command(path)
    if activation_command is None:
        return jsonify({"ok": False, "error": "未检测到本地 venv 环境"}), 404

    target = shlex.quote(str(path))
    applescript = f'''
    tell application "Terminal"
        activate
        do script "cd {target} && {activation_command} && clear && pwd"
    end tell
    '''
    subprocess.run(["osascript", "-e", applescript], check=True)
    return jsonify({"ok": True, "activationCommand": activation_command})


@app.post("/api/open/vscode")
def api_open_vscode():
    payload = request.get_json(silent=True) or {}
    path = Path(payload.get("path", "")).expanduser()
    if not path.exists():
        return jsonify({"ok": False, "error": "路径不存在"}), 404

    try:
        subprocess.run(["open", "-a", "Visual Studio Code", str(path)], check=True)
    except subprocess.CalledProcessError:
        return jsonify({"ok": False, "error": "VS Code 未安装或无法打开"}), 500
    return jsonify({"ok": True})


@app.post("/api/open/entry-point")
def api_open_entry_point():
    payload = request.get_json(silent=True) or {}
    path = Path(payload.get("path", "")).expanduser()
    entry_type = payload.get("entryType", "")
    if not path.exists() or not path.is_dir():
        return jsonify({"ok": False, "error": "项目路径不存在"}), 404

    entry_points = detect_entry_points(path)
    matched = next((entry for entry in entry_points if entry["type"] == entry_type), None)
    if matched is None:
        return jsonify({"ok": False, "error": "入口不存在"}), 404

    subprocess.run(["open", matched["path"]], check=True)
    return jsonify({"ok": True, "opened": matched})


@app.get("/<path:filename>")
def static_files(filename: str):
    return send_from_directory(BASE_DIR, filename)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5180, debug=True)
