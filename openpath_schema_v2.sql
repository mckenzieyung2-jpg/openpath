-- OpenPath Local-First Schema v2.1
-- Target: SQLite-first or PostgreSQL-compatible relational model
-- Scope: scan roots, projects, runtime profiles, entry points, launcher actions, favorites, recents, app settings

-- =========================================================
-- 1. App-level settings
-- =========================================================

create table if not exists app_settings (
    id integer primary key check (id = 1),
    theme varchar(20) not null default 'dark' check (theme in ('dark', 'light', 'system')),
    onboarding_completed boolean not null default false,
    default_open_action varchar(20) not null default 'terminal' check (default_open_action in ('terminal', 'finder', 'vscode')),
    preferred_editor varchar(40) not null default 'vscode' check (preferred_editor in ('vscode', 'cursor', 'zed', 'none')),
    scan_mode varchar(20) not null default 'guided' check (scan_mode in ('guided', 'automatic')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

insert into app_settings (id)
values (1)
on conflict (id) do nothing;

-- =========================================================
-- 2. Scan roots
-- =========================================================

create table if not exists scan_roots (
    id integer generated always as identity primary key,
    path text not null unique,
    label varchar(120),
    source_type varchar(20) not null default 'manual' check (source_type in ('system_default', 'manual', 'authorized')),
    is_active boolean not null default true,
    sort_order integer not null default 0,
    last_scanned_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_scan_roots_active on scan_roots(is_active);
create index if not exists idx_scan_roots_source_type on scan_roots(source_type);

-- =========================================================
-- 3. Projects discovered from local scan
-- =========================================================

create table if not exists projects (
    id integer generated always as identity primary key,
    scan_root_id integer references scan_roots(id) on delete set null,
    name varchar(160) not null,
    slug varchar(180),
    path text not null unique,
    project_type varchar(20) not null check (project_type in ('node', 'python', 'mixed', 'folder')),
    project_role varchar(30) not null default 'app' check (project_role in ('app', 'library', 'agent', 'tooling', 'config', 'unknown')),
    env_label varchar(120),
    launch_confidence integer not null default 50 check (launch_confidence between 0 and 100),
    has_readme boolean not null default false,
    has_env_file boolean not null default false,
    has_tests boolean not null default false,
    has_logs boolean not null default false,
    detected_config_path text,
    detected_readme_path text,
    detected_src_path text,
    detected_tests_path text,
    detected_logs_path text,
    last_scanned_at timestamptz,
    last_opened_at timestamptz,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_projects_scan_root_id on projects(scan_root_id);
create index if not exists idx_projects_project_type on projects(project_type);
create index if not exists idx_projects_project_role on projects(project_role);
create index if not exists idx_projects_last_opened_at on projects(last_opened_at desc);

-- =========================================================
-- 4. Runtime profile per project
-- =========================================================

create table if not exists project_runtime_profiles (
    project_id integer primary key references projects(id) on delete cascade,
    runtime_type varchar(20) not null check (runtime_type in ('node', 'python', 'mixed', 'none')),
    package_manager varchar(20) check (package_manager in ('npm', 'pnpm', 'yarn', 'bun', 'pip', 'poetry', 'uv', 'none')),
    python_env_type varchar(20) check (python_env_type in ('venv', '.venv', 'conda', 'poetry', 'uv', 'none')),
    entry_command text,
    dev_command text,
    test_command text,
    install_command text,
    activate_command text,
    shell_path text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- =========================================================
-- 5. Project entry points
-- =========================================================

create table if not exists project_entry_points (
    id integer generated always as identity primary key,
    project_id integer not null references projects(id) on delete cascade,
    entry_type varchar(30) not null check (entry_type in (
        'root',
        'readme',
        'config',
        'env_file',
        'src',
        'tests',
        'logs',
        'docs',
        'custom'
    )),
    label varchar(80) not null,
    relative_path text not null,
    absolute_path text,
    open_mode varchar(20) not null default 'finder' check (open_mode in ('finder', 'editor', 'terminal')),
    is_primary boolean not null default false,
    is_detected boolean not null default true,
    sort_order integer not null default 0,
    created_at timestamptz not null default now(),
    unique (project_id, entry_type, relative_path)
);

create index if not exists idx_project_entry_points_project_id on project_entry_points(project_id);
create index if not exists idx_project_entry_points_type on project_entry_points(project_id, entry_type);
create index if not exists idx_project_entry_points_primary on project_entry_points(project_id, is_primary);

-- =========================================================
-- 6. Launch actions available for a project
-- =========================================================

create table if not exists project_actions (
    id integer generated always as identity primary key,
    project_id integer not null references projects(id) on delete cascade,
    entry_point_id integer references project_entry_points(id) on delete set null,
    action_type varchar(30) not null check (action_type in (
        'open_terminal',
        'open_finder',
        'open_vscode',
        'copy_path',
        'activate_env',
        'run_dev_server',
        'run_test',
        'open_readme',
        'open_entry_point'
    )),
    label varchar(80) not null,
    command text,
    target_path text,
    is_primary boolean not null default false,
    is_enabled boolean not null default true,
    sort_order integer not null default 0,
    created_at timestamptz not null default now(),
    unique (project_id, action_type, coalesce(target_path, ''))
);

create index if not exists idx_project_actions_project_id on project_actions(project_id);
create index if not exists idx_project_actions_primary on project_actions(project_id, is_primary);

-- =========================================================
-- 7. Favorites
-- =========================================================

create table if not exists project_favorites (
    project_id integer primary key references projects(id) on delete cascade,
    pinned_rank integer,
    created_at timestamptz not null default now()
);

-- =========================================================
-- 8. Recents / open history
-- =========================================================

create table if not exists project_recents (
    id integer generated always as identity primary key,
    project_id integer not null references projects(id) on delete cascade,
    action_id integer references project_actions(id) on delete set null,
    entry_point_id integer references project_entry_points(id) on delete set null,
    opened_via varchar(20) not null default 'app' check (opened_via in ('app', 'finder', 'terminal', 'vscode', 'manual')),
    opened_at timestamptz not null default now()
);

create index if not exists idx_project_recents_project_id on project_recents(project_id);
create index if not exists idx_project_recents_opened_at on project_recents(opened_at desc);

-- =========================================================
-- 9. Optional tags for lightweight project organization
-- =========================================================

create table if not exists project_tags (
    id integer generated always as identity primary key,
    name varchar(40) not null unique,
    color varchar(20),
    created_at timestamptz not null default now()
);

create table if not exists project_tag_links (
    project_id integer not null references projects(id) on delete cascade,
    tag_id integer not null references project_tags(id) on delete cascade,
    primary key (project_id, tag_id)
);

create index if not exists idx_project_tag_links_tag_id on project_tag_links(tag_id);

-- =========================================================
-- 10. Helpful derived views
-- =========================================================

create or replace view launcher_projects_overview as
select
    p.id,
    p.name,
    p.slug,
    p.path,
    p.project_type,
    p.project_role,
    p.env_label,
    p.launch_confidence,
    p.has_readme,
    p.has_env_file,
    p.has_tests,
    p.has_logs,
    p.detected_config_path,
    p.detected_readme_path,
    p.detected_src_path,
    p.detected_tests_path,
    p.detected_logs_path,
    p.last_opened_at,
    p.last_scanned_at,
    case when pf.project_id is not null then true else false end as is_favorite,
    rp.runtime_type,
    rp.package_manager,
    rp.python_env_type,
    rp.dev_command,
    rp.activate_command,
    sr.label as scan_root_label,
    sr.path as scan_root_path
from projects p
left join project_favorites pf on pf.project_id = p.id
left join project_runtime_profiles rp on rp.project_id = p.id
left join scan_roots sr on sr.id = p.scan_root_id;

create or replace view launcher_stats as
select
    count(*) as total_projects,
    count(*) filter (where project_type = 'node') as node_projects,
    count(*) filter (where project_type = 'python') as python_projects,
    count(*) filter (where project_type = 'mixed') as mixed_projects,
    count(*) filter (where project_type = 'folder') as folder_projects,
    count(*) filter (where id in (select project_id from project_favorites)) as favorite_projects,
    count(*) filter (where has_readme = true) as projects_with_readme,
    count(*) filter (where detected_config_path is not null) as projects_with_config
from projects;
