const cardGrid = document.getElementById('cardGrid');
const recentGrid = document.getElementById('recentGrid');
const favoriteGrid = document.getElementById('favoriteGrid');
const searchInput = document.getElementById('searchInput');
const filterButtons = document.querySelectorAll('[data-filter]');
const rootsList = document.getElementById('rootsList');
const statusLine = document.getElementById('statusLine');
const refreshBtn = document.getElementById('refreshBtn');
const authorizeFolderBtn = document.getElementById('authorizeFolderBtn');
const resultCount = document.getElementById('resultCount');

const statTotal = document.getElementById('statTotal');
const statNode = document.getElementById('statNode');
const statPython = document.getElementById('statPython');
const statEntries = document.getElementById('statEntries');

let activeFilter = 'all';
let projectCards = [];

const labels = {
  node: 'Node', python: 'Python', favorite: '收藏', recent: '最近',
  folder: '目录', agent: 'Agent', mixed: 'Mixed', conda: 'Conda'
};

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

function inferRole(card) {
  const name = (card.name || '').toLowerCase();
  if (name.includes('agent') || name.includes('claw') || name.includes('bot')) return 'agent';
  if (card.type === 'python') return 'tooling';
  if (card.type === 'node') return 'app';
  return 'workspace';
}

function inferEnvStatus(card) {
  if (card.type === 'python') {
    if (card.hasLocalVenv) return '.venv detected';
    if (card.hasConda) return 'conda config detected';
    return 'python project';
  }
  if (card.type === 'node') return 'package.json detected';
  if (card.type === 'mixed') return 'multiple runtimes';
  return 'folder workspace';
}

function inferRecommendedAction(card) {
  if (card.type === 'python' && card.hasLocalVenv) return '激活环境';
  if (card.type === 'node' || card.type === 'mixed') return '打开 VS Code';
  return '终端打开';
}

function inferLastContext(card) {
  if (card.type === 'python') return '上次在终端中工作';
  if (card.type === 'node') return '上次在编辑器中工作';
  return '上次浏览项目文件';
}

function inferEntryPoints(card) {
  const items = [{ label: 'README', type: 'readme' }];
  if (card.type === 'python') items.push({ label: 'Config', type: 'config' }, { label: 'Src', type: 'src' }, { label: 'Tests', type: 'tests' });
  else if (card.type === 'node' || card.type === 'mixed') items.push({ label: 'Config', type: 'config' }, { label: 'App', type: 'src' }, { label: 'Logs', type: 'logs' });
  else items.push({ label: 'Root', type: 'root' }, { label: 'Docs', type: 'docs' });
  return items.slice(0, 4);
}

function inferLauncherActions(card, entryPoints) {
  const actions = [
    { label: '终端打开', kind: 'terminal', primary: true },
    { label: 'Finder 打开', kind: 'finder' },
    { label: '复制路径', kind: 'copy' }
  ];
  if (card.hasLocalVenv) actions.unshift({ label: '激活环境', kind: 'activate' });
  if (card.type === 'node' || card.type === 'mixed') actions.unshift({ label: '打开 VS Code', kind: 'vscode' });
  if (entryPoints.some((entry) => entry.type === 'config')) actions.push({ label: '打开配置', kind: 'entry', entryType: 'config' });
  return actions.slice(0, 4);
}

function enrichProject(card) {
  const tags = Array.isArray(card.tags) ? [...card.tags] : [];
  if (card.type && !tags.includes(card.type)) tags.push(card.type);
  if (card.hasConda && !tags.includes('conda')) tags.push('conda');
  const role = card.role || inferRole(card);
  if (role === 'agent' && !tags.includes('agent')) tags.push('agent');
  const entryPoints = card.entryPoints || inferEntryPoints(card);
  return {
    ...card,
    role,
    tags,
    envStatus: card.envStatus || inferEnvStatus(card),
    recommendedAction: card.recommendedAction || inferRecommendedAction(card),
    lastContext: card.lastContext || inferLastContext(card),
    entryPoints,
    launcherActions: card.launcherActions || inferLauncherActions(card, entryPoints)
  };
}

function renderRoots(roots) {
  rootsList.innerHTML = roots.length
    ? roots.map((root) => `<span class="root-pill">${escapeHtml(root)}</span>`).join('')
    : '<span class="root-pill">暂无扫描目录</span>';
}

function renderStats(stats) {
  statTotal.textContent = stats.total ?? '--';
  statNode.textContent = stats.node ?? '--';
  statPython.textContent = stats.python ?? '--';
  const totalEntries = projectCards.reduce((sum, card) => sum + card.entryPoints.length, 0);
  statEntries.textContent = totalEntries || '--';
}

function filterProjects() {
  const query = searchInput.value.trim().toLowerCase();
  return projectCards.filter((card) => {
    const haystack = [card.name, card.path, card.env, card.role, card.recommendedAction, ...card.entryPoints.map((entry) => entry.label)].join(' ').toLowerCase();
    return haystack.includes(query) && (activeFilter === 'all' || card.tags.includes(activeFilter));
  });
}

function renderMiniCollection(target, items, emptyText) {
  if (!items.length) {
    target.innerHTML = `<article class="mini-card glass-panel"><div class="mini-card__empty">${emptyText}</div></article>`;
    return;
  }
  target.innerHTML = items.slice(0, 4).map((card) => `
    <article class="mini-card">
      <div class="mini-card__topline"><div class="hero__badge">${card.tags.includes('recent') ? 'RECENT' : 'PINNED'}</div><span class="mini-card__role">${escapeHtml(card.role)}</span></div>
      <h3>${escapeHtml(card.name)}</h3>
      <div class="mini-card__path">${escapeHtml(card.display_path || card.path)}</div>
      <div class="mini-card__meta">${escapeHtml(card.envStatus)} · ${escapeHtml(card.updated)}</div>
      <div class="mini-card__entries">${card.entryPoints.slice(0, 3).map((entry) => `<span class="entry-pill">${escapeHtml(entry.label)}</span>`).join('')}</div>
    </article>
  `).join('');
}

function renderCards() {
  const filtered = filterProjects();
  resultCount.textContent = `${filtered.length} 个结果`;
  renderMiniCollection(recentGrid, projectCards.filter((card) => card.tags.includes('recent')), '还没有最近项目记录');
  renderMiniCollection(favoriteGrid, projectCards.filter((card) => card.tags.includes('favorite')), '还没有收藏项目');

  if (!filtered.length) {
    cardGrid.innerHTML = `<article class="empty-state glass-panel"><h3>没找到匹配项目</h3><p>试试换一个关键词，或者重新扫描目录。</p></article>`;
    return;
  }

  cardGrid.innerHTML = filtered.map((card) => `
    <article class="path-card launcher-card">
      <div class="path-card__top"><div class="hero__badge">${escapeHtml(card.role).toUpperCase()}</div><span>${escapeHtml(card.updated)}</span></div>
      <div class="launcher-card__headline">
        <div><h3 class="path-card__name">${escapeHtml(card.name)}</h3><div class="launcher-card__subline">${escapeHtml(card.envStatus)} · 推荐：${escapeHtml(card.recommendedAction)}</div></div>
        <div class="launcher-card__confidence">${escapeHtml(card.type)}</div>
      </div>
      <div class="path-card__path">${escapeHtml(card.display_path || card.path)}</div>
      <div class="path-card__tags">${card.tags.map((tag) => `<span class="tag tag--${tag}">${labels[tag] || tag}</span>`).join('')}</div>
      <div class="launcher-card__section"><div class="launcher-card__label">启动动作</div><div class="launcher-actions-row">${card.launcherActions.map((action) => `<button class="${action.primary ? 'primary-btn' : 'secondary-btn'} launcher-action-btn" data-action-kind="${escapeHtml(action.kind)}" data-path="${escapeHtml(card.path)}" data-project="${escapeHtml(card.name)}" data-entry-type="${escapeHtml(action.entryType || '')}">${escapeHtml(action.label)}</button>`).join('')}</div></div>
      <div class="launcher-card__section"><div class="launcher-card__label">关键入口</div><div class="entry-points-row">${card.entryPoints.map((entry) => `<button class="entry-point-btn" data-entry="${escapeHtml(entry.label)}" data-entry-type="${escapeHtml(entry.type)}" data-path="${escapeHtml(card.path)}" data-project="${escapeHtml(card.name)}">${escapeHtml(entry.label)}</button>`).join('')}</div></div>
      <div class="path-card__meta"><span>${escapeHtml(card.lastContext)}</span><span>ready</span></div>
    </article>
  `).join('');

  attachCardActions();
}

function attachCardActions() {
  document.querySelectorAll('[data-action-kind]').forEach((button) => {
    button.addEventListener('click', async () => {
      const kind = button.dataset.actionKind;
      const path = button.dataset.path;
      const project = button.dataset.project;
      const entryType = button.dataset.entryType;
      if (kind === 'copy') {
        try {
          await navigator.clipboard.writeText(path);
          statusLine.textContent = `已复制 ${project} 的路径。`;
        } catch {
          statusLine.textContent = '复制失败，可能是浏览器权限限制。';
        }
        return;
      }
      if (kind === 'finder') return postAction('/api/open/finder', { path }, `已在 Finder 中打开 ${project}`);
      if (kind === 'terminal') return postAction('/api/open/terminal', { path }, `已在终端中打开 ${project}`);
      if (kind === 'activate') return postAction('/api/open/activate-env', { path }, `已为 ${project} 打开并激活本地环境`);
      if (kind === 'vscode') return postAction('/api/open/vscode', { path }, `已在 VS Code 中打开 ${project}`);
      if (kind === 'entry' && entryType) {
        return postAction('/api/open/entry-point', { path, entryType }, `已打开 ${project} 的 ${entryType} 入口`);
      }
    });
  });

  document.querySelectorAll('[data-entry]').forEach((button) => {
    button.addEventListener('click', () => {
      postAction(
        '/api/open/entry-point',
        { path: button.dataset.path, entryType: button.dataset.entryType },
        `已打开 ${button.dataset.project} 的 ${button.dataset.entry} 入口`
      );
    });
  });
}

async function postAction(endpoint, payload, successMessage) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error('请求失败');
    statusLine.textContent = successMessage;
  } catch {
    statusLine.textContent = `操作失败：${payload.path}`;
  }
}

async function loadProjects() {
  statusLine.textContent = '正在扫描本地工作区…';
  refreshBtn.disabled = true;
  try {
    const response = await fetch('/api/projects');
    if (!response.ok) throw new Error('API 请求失败');
    const data = await response.json();
    projectCards = (data.projects || []).map(enrichProject);
    renderRoots(data.roots || []);
    renderStats(data.stats || {});
    renderCards();
    statusLine.textContent = `已整理 ${projectCards.length} 个项目工作区。`;
  } catch {
    cardGrid.innerHTML = `<article class="empty-state glass-panel"><h3>本地扫描服务还没启动</h3><p>请先运行 OpenPath 本地服务，再刷新工作台。</p></article>`;
    recentGrid.innerHTML = '<article class="mini-card glass-panel"><div class="mini-card__empty">等待本地服务连接</div></article>';
    favoriteGrid.innerHTML = '<article class="mini-card glass-panel"><div class="mini-card__empty">等待本地服务连接</div></article>';
    resultCount.textContent = '0 个结果';
    statEntries.textContent = '--';
    statusLine.textContent = '连接失败：请先启动 openpath/server.py';
  } finally {
    refreshBtn.disabled = false;
  }
}

async function authorizeFolderAccess() {
  if (!window.showDirectoryPicker) {
    statusLine.textContent = '当前浏览器不支持文件夹授权选择。';
    return;
  }
  try {
    const handle = await window.showDirectoryPicker();
    statusLine.textContent = `已授权文件夹：${handle.name}`;
  } catch {
    statusLine.textContent = '你取消了文件夹授权。';
  }
}

searchInput.addEventListener('input', renderCards);
refreshBtn.addEventListener('click', loadProjects);
authorizeFolderBtn.addEventListener('click', authorizeFolderAccess);
filterButtons.forEach((button) => button.addEventListener('click', () => {
  filterButtons.forEach((item) => item.classList.remove('active'));
  button.classList.add('active');
  activeFilter = button.dataset.filter;
  renderCards();
}));

loadProjects();
