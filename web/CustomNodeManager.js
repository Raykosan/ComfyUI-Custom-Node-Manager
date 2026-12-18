import { app } from "../../../scripts/app.js";

console.log("🦊 CNM JS v38 (settings-fix) loaded at", new Date().toLocaleTimeString());

const STORAGE_KEY = "CustomNodeManager.ShowTopbarIcon";

let _cnmToken = null;
let _cnmTokenPromise = null;

let _allNodes = [];
let _query = "";
let _listSource = "";
let _serverRestarting = false;
let _updates = {};
let _updatesCheckedAt = null;
let _updatesChecking = false;
let _filterHasUpdate = false;
let _updatesPollTimer = null;
let _selected = new Set();

const I18N = {
    latest_version: {
        en: "Latest version",
        zh: "最新版本",
        ru: "Последняя версия",
    },
    latest_version_tip: {
        en: "Pull the latest commit from the current branch",
        zh: "从当前分支拉取最新提交",
        ru: "Подтянуть последний коммит текущей ветки",
    },
    switch_version_tip: {
        en: "Switch this node to a specific version",
        zh: "将此节点切换到指定版本",
        ru: "Переключить ноду на конкретную версию",
    },
    version_picker_hint: {
        en: "Click a version to switch the node.",
        zh: "点击版本以切换节点。",
        ru: "Кликните версию, чтобы переключить ноду.",
    },
    versions_failed_title: {
        en: "Failed to read versions",
        zh: "无法读取版本",
        ru: "Не удалось прочитать версии",
    },
    versions_failed_msg: {
        en: "Could not read the version list. Make sure the node has a valid .git directory.",
        zh: "无法读取版本列表。请确认该节点具有有效的 .git 目录。",
        ru: "Не удалось прочитать список версий. Убедитесь, что у ноды есть валидная папка .git.",
    },
    task_failed_title: {
        en: "Task failed to start",
        zh: "任务启动失败",
        ru: "Не удалось запустить задачу",
    },
    restarting_msg: {
        en: "⏳ ComfyUI is restarting… please wait",
        zh: "⏳ ComfyUI 正在重启… 请稍候",
        ru: "⏳ ComfyUI перезагружается… подождите",
    },
    install_message: {
        en: "Clones the repository into custom_nodes and installs requirements.txt.",
        zh: "将仓库克隆到 custom_nodes 并安装 requirements.txt。",
        ru: "Клонирует репозиторий в custom_nodes и установит зависимости из requirements.txt.",
    },
    remove_message: {
        en: "The folder will be deleted completely, including .git and all local files. This action cannot be undone.",
        zh: "该文件夹将被彻底删除，包括 .git 和所有本地文件。此操作不可撤销。",
        ru: "Папка будет удалена полностью, включая .git и все локальные файлы. Это действие необратимо.",
    },
    stash_tip: {
        en: "Stashed changes — click to manage",
        zh: "已暂存的更改 — 点击管理",
        ru: "Отложенные изменения — клик для управления",
    },
    stash_picker_title: {
        en: "Stashed changes",
        zh: "已暂存的更改",
        ru: "Отложенные изменения",
    },
    stash_picker_hint: {
        en: "Restore applies the changes back to the working tree. Drop deletes them permanently.",
        zh: "恢复会将更改应用回工作区。丢弃将永久删除它们。",
        ru: "Restore вернёт изменения в файлы ноды. Drop удалит их навсегда.",
    },
    stash_empty: {
        en: "No stashed changes.",
        zh: "没有已暂存的更改。",
        ru: "Отложенных изменений нет.",
    },
    stash_fetch_failed_title: {
        en: "Failed to read stashes",
        zh: "无法读取暂存",
        ru: "Не удалось прочитать stash'и",
    },
    stash_fetch_failed_msg: {
        en: "Could not read the stash list for this node.",
        zh: "无法读取该节点的暂存列表。",
        ru: "Не удалось прочитать список stash'ей для этой ноды.",
    },
    stash_pop_failed_title: {
        en: "Restore failed",
        zh: "恢复失败",
        ru: "Не удалось восстановить",
    },
    stash_drop_failed_title: {
        en: "Drop failed",
        zh: "丢弃失败",
        ru: "Не удалось удалить",
    },
    stash_restore_btn: {
        en: "Restore",
        zh: "恢复",
        ru: "Восстановить",
    },
    stash_drop_btn: {
        en: "Drop",
        zh: "丢弃",
        ru: "Удалить",
    },
    stash_was_at: {
        en: "Was stashed at {ref}",
        zh: "暂存于 {ref}",
        ru: "Было отложено на {ref}",
    },
    stash_files_changed: {
        en: "{n} files changed",
        zh: "{n} 个文件已更改",
        ru: "Изменено файлов: {n}",
    },
    stash_show_all: {
        en: "Show all",
        zh: "显示全部",
        ru: "Показать все",
    },
    stash_show_less: {
        en: "Show less",
        zh: "收起",
        ru: "Свернуть",
    },
    stash_and_more: {
        en: "… and {n} more",
        zh: "… 还有 {n} 个",
        ru: "… и ещё {n}",
    },
    check_updates_btn: {
        en: "Check updates",
        zh: "检查更新",
        ru: "Проверить обновления",
    },
    check_updates_btn_tip: {
        en: "Compare local commits with remote branches",
        zh: "将本地提交与远程分支比较",
        ru: "Сравнить локальные коммиты с удалёнными ветками",
    },
    updates_chip_tip: {
        en: "Click to show only nodes with updates",
        zh: "点击仅显示有更新的节点",
        ru: "Кликните, чтобы показать только ноды с обновлением",
    },
    updates_checking: {
        en: "checking…",
        zh: "检查中…",
        ru: "проверка…",
    },
    update_available_tip: {
        en: "Update available — remote: {ref}",
        zh: "有可用更新 — 远程: {ref}",
        ru: "Доступно обновление — удалённый: {ref}",
    },
    badge_not_a_node: {
        en: "not a node",
        zh: "不是节点",
        ru: "не нода",
    },
    badge_no_git: {
        en: "no git remote",
        zh: "无 git 远程",
        ru: "нет git",
    },
    attach_remote_btn: {
        en: "Attach Git Remote",
        zh: "关联 Git 远程",
        ru: "Привязать Git",
    },
    attach_remote_tip: {
        en: "Turn this folder into a git repository linked to a remote. Existing files are not touched.",
        zh: "将此文件夹转换为链接到远程的 git 仓库。不会修改现有文件。",
        ru: "Превратить папку в git-репозиторий. Существующие файлы не перезаписываются.",
    },
    attach_remote_title: {
        en: "Attach Git Remote",
        zh: "关联 Git 远程",
        ru: "Привязать Git Remote",
    },
    attach_remote_msg: {
        en: "Enter the Git URL. Files in the folder will NOT be overwritten.",
        zh: "输入 Git URL。文件夹中的文件不会被覆盖。",
        ru: "Введите Git URL. Файлы в папке НЕ будут перезаписаны.",
    },
    attach_remote_ok: {
        en: "Attach",
        zh: "关联",
        ru: "Привязать",
    },
    attach_remote_success_title: {
        en: "Git remote attached",
        zh: "已关联 Git 远程",
        ru: "Git remote привязан",
    },
    attach_remote_success_msg: {
        en: "Branch: {branch}\nFiles differing from remote: {changed}",
        zh: "分支: {branch}\n与远程不同的文件数: {changed}",
        ru: "Ветка: {branch}\nОтличается от remote файлов: {changed}",
    },
    attach_remote_failed_title: {
        en: "Attach failed",
        zh: "关联失败",
        ru: "Не удалось привязать",
    },
    select_all: {
        en: "Select all",
        zh: "全选",
        ru: "Выбрать все",
    },
    deselect_all: {
        en: "Deselect all",
        zh: "取消全选",
        ru: "Снять выделение",
    },
    clear_selection: {
        en: "Clear",
        zh: "清除",
        ru: "Сбросить",
    },
    selected_count: {
        en: "{n} selected",
        zh: "已选 {n}",
        ru: "Выбрано: {n}",
    },
    update_selected: {
        en: "Update {n} selected",
        zh: "更新 {n} 个",
        ru: "Обновить выбранные ({n})",
    },
    batch_update_confirm_title: {
        en: "Update {n} nodes?",
        zh: "更新 {n} 个节点？",
        ru: "Обновить {n} нод?",
    },
    batch_update_confirm_msg: {
        en: "Each node will run: git fetch + git pull --ff-only. Local changes (if any) will be auto-stashed.",
        zh: "每个节点将执行：git fetch + git pull --ff-only。本地更改将自动暂存。",
        ru: "Для каждой ноды будет выполнен git fetch + git pull --ff-only. Локальные изменения автосохранятся в stash.",
    },
    batch_update_ok: {
        en: "Update",
        zh: "更新",
        ru: "Обновить",
    },
    version_source_github: {
        en: "listed from GitHub API",
        zh: "来自 GitHub API",
        ru: "список получен через GitHub API",
    },
    version_source_local: {
        en: "listed from local git",
        zh: "来自本地 git",
        ru: "список получен из локального git",
    },
    all_nodes_btn: {
        en: "All Nodes",
        zh: "所有节点",
        ru: "Все ноды",
    },
    all_nodes_tip: {
        en: "Show all nodes (reset filters)",
        zh: "显示所有节点（重置筛选）",
        ru: "Показать все ноды (сбросить фильтры)",
    },
    language_label: {
        en: "Language",
        zh: "语言",
        ru: "Язык",
    },
    language_btn_tip: {
        en: "Change UI language",
        zh: "更改界面语言",
        ru: "Сменить язык интерфейса",
    },
    clean_vram_btn: {
        en: "Clean VRAM",
        zh: "清理显存",
        ru: "Очистить VRAM",
    },
    clean_vram_tip: {
        en: "Unload models and free GPU memory",
        zh: "卸载模型并释放显存",
        ru: "Выгрузить модели и освободить VRAM",
    },
    clean_vram_done: {
        en: "VRAM cleaned",
        zh: "显存已清理",
        ru: "VRAM очищена",
    },
    clean_vram_failed: {
        en: "Failed to clean VRAM",
        zh: "清理显存失败",
        ru: "Не удалось очистить VRAM",
    },
    updates_indicator_tip: {
        en: "{n} updates available",
        zh: "发现 {n} 个更新",
        ru: "Доступно обновлений: {n}",
    },
    updates_none_tip: {
        en: "No updates available",
        zh: "没有可用更新",
        ru: "Обновлений нет",
    },
    preview_title: {
        en: "Update — {folder}",
        zh: "更新 — {folder}",
        ru: "Обновление — {folder}",
    },
    preview_commits_header: {
        en: "{n} commit(s) to pull:",
        zh: "将拉取 {n} 个提交：",
        ru: "Будет получено коммитов: {n}",
    },
    preview_more_commits: {
        en: "… and {n} more commits",
        zh: "… 还有 {n} 个提交",
        ru: "… и ещё {n} коммитов",
    },
    preview_no_commits: {
        en: "Already up to date.",
        zh: "已是最新。",
        ru: "Уже актуально.",
    },
    preview_stats: {
        en: "{files} file(s) changed · +{ins} −{del}",
        zh: "已更改 {files} 个文件 · +{ins} −{del}",
        ru: "Изменено файлов: {files} · +{ins} −{del}",
    },
    preview_more_files: {
        en: "… and {n} more files",
        zh: "… 还有 {n} 个文件",
        ru: "… и ещё {n} файлов",
    },
    preview_dirty_warning: {
        en: "⚠ Local changes will be auto-stashed before update.",
        zh: "⚠ 更新前将自动暂存本地更改。",
        ru: "⚠ Локальные изменения будут автоматически сохранены в stash.",
    },
    preview_update_btn: {
        en: "Update now",
        zh: "立即更新",
        ru: "Обновить",
    },
    preview_failed_title: {
        en: "Preview unavailable",
        zh: "无法预览",
        ru: "Не удалось получить превью",
    },
    preview_already_up_to_date: {
        en: "Already up to date",
        zh: "已是最新",
        ru: "Обновлений нет",
    },
};

const LANGUAGES = [
    { value: "auto", label: "Auto (follow ComfyUI)" },
    { value: "en", label: "English" },
    { value: "zh", label: "中文" },
    { value: "ru", label: "Русский" },
];

function _getSettingValue(id) {
    try {
        const v = app?.ui?.settings?.getSettingValue?.(id);
        if (v !== undefined) return v;
    } catch (e) { }
    try {
        const v = app?.extensionManager?.setting?.getSettingValue?.(id);
        if (v !== undefined) return v;
    } catch (e) { }
    return undefined;
}

function _setSettingValue(id, value) {
    try {
        app?.ui?.settings?.setSettingValue?.(id, value);
        return;
    } catch (e) { }
    try {
        app?.extensionManager?.setting?.setSettingValue?.(id, value);
    } catch (e) { }
}

function _getLocaleOverride() {
    const v = _getSettingValue("CustomNodeManager.Locale");
    if (typeof v === "string" && v) return v;
    return "auto";
}

function _detectLocale() {
    try {
        const override = _getLocaleOverride();
        if (override && override !== "auto") {
            if (override === "zh") return "zh";
            if (override === "ru") return "ru";
            if (override === "en") return "en";
        }
    } catch (e) { }

    try {
        const v = _getSettingValue("Comfy.Locale");
        if (typeof v === "string" && v) {
            const low = v.toLowerCase();
            if (low.startsWith("zh")) return "zh";
            if (low.startsWith("ru")) return "ru";
            return "en";
        }
    } catch (e) { }

    const nav = (navigator.language || "en").toLowerCase();
    if (nav.startsWith("zh")) return "zh";
    if (nav.startsWith("ru")) return "ru";
    return "en";
}

function _t(key) {
    const entry = I18N[key];
    if (!entry) return key;
    const loc = _detectLocale();
    return entry[loc] || entry.en;
}

function _tf(key, vars) {
    let s = _t(key);
    for (const [k, v] of Object.entries(vars || {})) {
        s = s.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
    return s;
}

async function _ensureToken() {
    if (_cnmToken) return _cnmToken;
    if (_cnmTokenPromise) return _cnmTokenPromise;

    _cnmTokenPromise = (async () => {
        try {
            const res = await fetch("/custom_node_manager/token", { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            _cnmToken = data.token;
            return _cnmToken;
        } catch (e) {
            console.error("🦊 Failed to obtain session token:", e);
            _cnmTokenPromise = null;
            throw e;
        }
    })();

    return _cnmTokenPromise;
}

async function _authedFetch(url, opts = {}) {
    await _ensureToken();
    const headers = { ...(opts.headers || {}) };
    if (_cnmToken) headers["X-CNM-Token"] = _cnmToken;
    return fetch(url, { ...opts, headers });
}

app.registerExtension({
    name: "CustomNodeManager",

    async setup() {
        injectStyles();

        app.ui.settings.addSetting({
            id: "CustomNodeManager.Open",
            name: "Custom Node Manager",
            type: () => buildSettingsEntry(),
        });

        app.ui.settings.addSetting({
            id: "CustomNodeManager.GitHubToken",
            name: "GitHub Token (optional)",
            type: "text",
            defaultValue: "",
        });

        app.ui.settings.addSetting({
            id: "CustomNodeManager.Locale",
            name: "Language",
            type: () => {
                const wrap = document.createElement("div");
                wrap.style.display = "flex";
                wrap.style.alignItems = "center";
                wrap.style.gap = "8px";

                const select = document.createElement("select");
                select.className = "cnm-settings-select";
                for (const lang of LANGUAGES) {
                    const opt = document.createElement("option");
                    opt.value = lang.value;
                    opt.textContent = lang.label;
                    select.appendChild(opt);
                }
                select.value = _getLocaleOverride();
                select.onchange = () => {
                    _setSettingValue("CustomNodeManager.Locale", select.value);
                    _retranslateUI();
                };

                wrap.appendChild(select);
                return wrap;
            },
        });

        if (localStorage.getItem(STORAGE_KEY) === "true") {
            waitForActionBar((bar) => injectTopbarButton(bar));
        }

        _startTopbarWatchdog();

        _ensureToken().catch((e) => {
            console.warn("🦊 Token prefetch failed (will retry on demand):", e);
        });
    },
});

function buildSettingsEntry() {
    const container = document.createElement("div");
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.gap = "8px";

    const toggleRow = document.createElement("label");
    toggleRow.style.display = "flex";
    toggleRow.style.alignItems = "center";
    toggleRow.style.gap = "10px";
    toggleRow.style.cursor = "pointer";

    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = localStorage.getItem(STORAGE_KEY) === "true";
    toggle.onchange = () => {
        localStorage.setItem(STORAGE_KEY, toggle.checked ? "true" : "false");
        const existing = document.getElementById("cnm-topbar-block");
        if (toggle.checked) {
            waitForActionBar((bar) => injectTopbarButton(bar));
        } else if (existing) {
            existing.remove();
        }
    };

    const toggleLabel = document.createElement("span");
    toggleLabel.textContent = "Show icon in top menu";
    toggleLabel.style.color = "var(--fg-color)";

    toggleRow.appendChild(toggle);
    toggleRow.appendChild(toggleLabel);

    const openBtn = document.createElement("button");
    openBtn.className = "cnm-btn cnm-btn-primary";
    openBtn.textContent = "Open Custom Node Manager";
    openBtn.style.alignSelf = "flex-start";
    openBtn.onclick = () => { _closeSettingsAndOpenManager(); };

    container.appendChild(toggleRow);
    container.appendChild(openBtn);
    return container;
}

function closeComfySettingsDialog() {
    // 1. Command API (не выходим после — на 0.49 команда может быть no-op)
    try {
        const cmd = app?.extensionManager?.command;
        if (cmd?.executeCommand) {
            try { cmd.executeCommand("Comfy.CloseSettingsDialog"); } catch (e) { }
        }
    } catch (e) { }

    // 2. Объекты диалогов по разным путям API
    for (const path of [
        "ui.settings.dialog",
        "extensionManager.dialog",
        "extensionManager.setting",
    ]) {
        try {
            const parts = path.split(".");
            let obj = app;
            for (const p of parts) obj = obj?.[p];
            if (obj && typeof obj.close === "function") {
                try { obj.close(); } catch (e) { }
            }
        } catch (e) { }
    }

    // 3. Видимые кнопки закрытия
    const selectors = [
        ".p-dialog.p-component .p-dialog-header-close",
        ".p-dialog .p-dialog-header-close",
        ".p-dialog-header .p-dialog-header-close",
        "[role='dialog'] .p-dialog-header-close",
        "[role='dialog'] [aria-label='Close']",
        "[role='dialog'] [aria-label='close']",
        "[role='dialog'] button[aria-label*='lose']",
        ".settings-dialog [aria-label='Close']",
        ".settings-dialog .close",
        "[data-testid='settings-close']",
        ".p-dialog-close-button",
        ".p-dialog-header-icons button",
    ];
    let closedByButton = false;
    for (const sel of selectors) {
        const buttons = document.querySelectorAll(sel);
        for (const btn of buttons) {
            if (btn.offsetParent !== null || btn.getClientRects().length > 0) {
                try { btn.click(); closedByButton = true; } catch (e) { }
                break;
            }
        }
        if (closedByButton) break;
    }

    // 4. Escape — если кнопка не нашлась
    if (!closedByButton) {
        try {
            document.dispatchEvent(new KeyboardEvent("keydown", {
                key: "Escape", code: "Escape",
                keyCode: 27, which: 27,
                bubbles: true, cancelable: true,
            }));
        } catch (e) { }
    }
}

function _clearInertAttributes() {
    try {
        document.querySelectorAll("[inert]").forEach((el) => {
            el.removeAttribute("inert");
        });
    } catch (e) { }
}

async function _closeSettingsAndOpenManager() {
    closeComfySettingsDialog();

    // Даём диалогу время закрыться (PrimeVue анимация ~150-300мс)
    await new Promise((r) => setTimeout(r, 250));

    // Страховка: если ComfyUI поставил inert на #app/body и не снял — снимаем
    _clearInertAttributes();

    await new Promise((r) => setTimeout(r, 60));
    openManagerModal();
}

function waitForActionBar(callback) {
    const existing = document.querySelector(".actionbar-container");
    if (existing) return callback(existing);

    const observer = new MutationObserver(() => {
        const bar = document.querySelector(".actionbar-container");
        if (bar) {
            observer.disconnect();
            callback(bar);
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 30000);
}

function injectTopbarButton(actionBar) {
    if (localStorage.getItem(STORAGE_KEY) !== "true") return;
    if (document.getElementById("cnm-topbar-block")) return;
    if (!actionBar || !document.body.contains(actionBar)) return;

    const block = document.createElement("div");
    block.id = "cnm-topbar-block";
    block.className = "cnm-topbar-block";

    const managerBtn = document.createElement("button");
    managerBtn.className = "cnm-topbar-btn";
    managerBtn.title = "Custom Node Manager";
    managerBtn.innerHTML = `<span class="cnm-topbar-icon">🦊</span>`;
    managerBtn.onclick = () => openManagerModal();
    block.appendChild(managerBtn);

    const vramBtn = document.createElement("button");
    vramBtn.className = "cnm-topbar-btn";
    vramBtn.id = "cnm-topbar-vram";
    vramBtn.title = _t("clean_vram_tip");
    vramBtn.innerHTML = `<span class="cnm-topbar-icon">🧹</span>`;
    vramBtn.onclick = () => cleanVram();
    block.appendChild(vramBtn);

    const updatesBtn = document.createElement("button");
    updatesBtn.className = "cnm-topbar-btn cnm-topbar-updates";
    updatesBtn.id = "cnm-topbar-updates";
    updatesBtn.title = _t("updates_none_tip");
    updatesBtn.innerHTML = `<span class="cnm-topbar-icon">🔔</span>`;
    updatesBtn.onclick = () => openManagerModal({ hasUpdateFilter: true, triggerCheck: true });
    block.appendChild(updatesBtn);

    const runContainer = actionBar.querySelector(".flex.h-full.items-center");
    if (runContainer) {
        actionBar.insertBefore(block, runContainer);
    } else {
        actionBar.appendChild(block);
    }

    loadUpdates().then(() => _refreshTopbarUpdates());
}

function _startTopbarWatchdog() {
    if (window.__cnmTopbarWatchdog) return;
    window.__cnmTopbarWatchdog = true;

    setInterval(() => {
        if (localStorage.getItem(STORAGE_KEY) !== "true") return;

        const block = document.getElementById("cnm-topbar-block");
        const bar = document.querySelector(".actionbar-container");

        if (!bar) return;

        if (!block) {
            injectTopbarButton(bar);
            return;
        }

        if (!bar.contains(block)) {
            try { block.remove(); } catch (e) { }
            injectTopbarButton(bar);
            return;
        }

        if (!block.classList.contains("cnm-topbar-block")) {
            block.classList.add("cnm-topbar-block");
        }
    }, 500);
}

async function cleanVram() {
    const btn = document.getElementById("cnm-topbar-vram");
    if (btn) btn.disabled = true;

    try {
        const res = await fetch("/free", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ unload_models: true, free_memory: true }),
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        cnmToast(_t("clean_vram_done"), "success");
    } catch (e) {
        console.error("🦊 clean VRAM failed:", e);
        cnmToast(_t("clean_vram_failed"), "error");
    } finally {
        if (btn) btn.disabled = false;
    }
}

function _refreshTopbarUpdates() {
    const btn = document.getElementById("cnm-topbar-updates");
    if (!btn) return;

    const count = Object.values(_updates).filter((u) => u && u.has_update).length;
    const iconEl = btn.querySelector(".cnm-topbar-icon");
    let numEl = btn.querySelector(".cnm-topbar-num");

    if (count > 0) {
        if (!numEl) {
            numEl = document.createElement("span");
            numEl.className = "cnm-topbar-num";
            btn.appendChild(numEl);
        }
        numEl.textContent = count;
        btn.classList.add("cnm-topbar-updates-active");
        btn.title = _tf("updates_indicator_tip", { n: count });
    } else {
        if (numEl) numEl.remove();
        btn.classList.remove("cnm-topbar-updates-active");
        btn.title = _t("updates_none_tip");
    }
}

function openManagerModal(opts = {}) {
    if (document.getElementById("cnm-overlay")) return;

    _allNodes = [];
    _query = "";
    _listSource = "";
    _selected.clear();
    _filterHasUpdate = !!opts.hasUpdateFilter;

    const overlay = document.createElement("div");
    overlay.id = "cnm-overlay";
    overlay.className = "cnm-overlay";
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };

    const modal = document.createElement("div");
    modal.className = "cnm-modal";

    const header = document.createElement("div");
    header.className = "cnm-header";
    header.innerHTML = `<div class="cnm-title">🦊 Custom Node Manager <span style="font-size:11px;color:var(--descrip-text);font-weight:400;">(js v38)</span></div>`;

    const closeBtn = document.createElement("button");
    closeBtn.className = "cnm-btn cnm-btn-small";
    closeBtn.textContent = "✕";
    closeBtn.onclick = () => overlay.remove();
    header.appendChild(closeBtn);

    const toolbar = document.createElement("div");
    toolbar.className = "cnm-toolbar";

    const allNodesBtn = document.createElement("button");
    allNodesBtn.className = "cnm-btn cnm-btn-primary";
    allNodesBtn.id = "cnm-all-nodes-btn";
    allNodesBtn.textContent = "📂 " + _t("all_nodes_btn");
    allNodesBtn.title = _t("all_nodes_tip");
    allNodesBtn.onclick = resetToAllNodes;

    const installBtn = document.createElement("button");
    installBtn.className = "cnm-btn";
    installBtn.textContent = "➕ Install";
    installBtn.onclick = installFromUrl;

    const refreshBtn = document.createElement("button");
    refreshBtn.className = "cnm-btn";
    refreshBtn.textContent = "🔄 Rescan";
    refreshBtn.onclick = () => loadNodes(refreshBtn, { preferCache: false });

    const checkBtn = document.createElement("button");
    checkBtn.className = "cnm-btn";
    checkBtn.id = "cnm-check-btn";
    checkBtn.textContent = "⬆ " + _t("check_updates_btn");
    checkBtn.title = _t("check_updates_btn_tip");
    checkBtn.onclick = () => triggerCheckUpdates();

    const searchWrap = document.createElement("div");
    searchWrap.className = "cnm-search-wrap";

    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "cnm-search";
    searchInput.placeholder = "🔍 search…";
    searchInput.autocomplete = "off";
    searchInput.spellcheck = false;

    const searchClear = document.createElement("button");
    searchClear.type = "button";
    searchClear.className = "cnm-search-clear";
    searchClear.textContent = "✕";
    searchClear.title = "Clear filter";
    searchClear.style.display = "none";
    searchClear.onclick = () => {
        searchInput.value = "";
        _query = "";
        searchClear.style.display = "none";
        applyFilterAndRender();
        searchInput.focus();
    };

    searchInput.addEventListener("input", () => {
        _query = searchInput.value;
        searchClear.style.display = _query ? "flex" : "none";
        applyFilterAndRender();
    });
    searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            searchInput.value = "";
            _query = "";
            searchClear.style.display = "none";
            applyFilterAndRender();
            searchInput.blur();
        }
    });

    searchWrap.appendChild(searchInput);
    searchWrap.appendChild(searchClear);

    const updatesChip = document.createElement("button");
    updatesChip.className = "cnm-updates-chip";
    updatesChip.id = "cnm-updates-chip";
    updatesChip.style.display = "none";
    updatesChip.onclick = () => {
        _filterHasUpdate = !_filterHasUpdate;
        if (!_filterHasUpdate) _selected.clear();
        applyFilterAndRender();
    };

    const statusEl = document.createElement("span");
    statusEl.className = "cnm-status";

    const langBtn = document.createElement("button");
    langBtn.className = "cnm-btn cnm-btn-small cnm-lang-btn";
    langBtn.id = "cnm-lang-btn";
    langBtn.onclick = openLanguagePicker;

    const langGlobe = document.createElement("span");
    langGlobe.className = "cnm-lang-globe";
    langGlobe.textContent = "🌐";
    langBtn.appendChild(langGlobe);

    const langCode = document.createElement("span");
    langCode.className = "cnm-lang-code";
    langCode.id = "cnm-lang-code";
    langCode.textContent = _getCurrentLangCode();
    langBtn.appendChild(langCode);

    toolbar.appendChild(allNodesBtn);
    toolbar.appendChild(installBtn);
    toolbar.appendChild(refreshBtn);
    toolbar.appendChild(checkBtn);
    toolbar.appendChild(searchWrap);
    toolbar.appendChild(updatesChip);
    toolbar.appendChild(statusEl);
    toolbar.appendChild(langBtn);

    const selectBar = document.createElement("div");
    selectBar.className = "cnm-select-bar";
    selectBar.id = "cnm-select-bar";
    selectBar.style.display = "none";

    const listEl = document.createElement("div");
    listEl.className = "cnm-list";
    listEl.id = "cnm-list";

    modal.appendChild(header);
    modal.appendChild(toolbar);
    modal.appendChild(selectBar);
    modal.appendChild(listEl);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    injectStyles();

    (async () => {
        await loadUpdates();
        await loadNodes(refreshBtn, { preferCache: true });
        if (opts.triggerCheck) {
            triggerCheckUpdates();
        } else {
            maybeAutoCheckUpdates();
        }
    })();
}

async function loadNodes(refreshBtn, { preferCache = false } = {}) {
    const list = document.getElementById("cnm-list");
    if (!list) return;

    if (refreshBtn) refreshBtn.disabled = true;

    let nodes = null;

    if (preferCache) {
        try {
            const res = await fetch("/custom_node_manager/cache", { cache: "no-store" });
            const cached = await res.json();
            const arr = Object.values(cached.nodes || {});

            if (arr.length >= 3) {
                nodes = arr;
                _listSource = `cached · ${cached.updated || ""}`;
            } else if (arr.length > 0) {
                console.warn(
                    `🦊 Cache has only ${arr.length} node(s), forcing full scan`
                );
            }
        } catch (e) { }
    }

    if (!nodes) {
        list.innerHTML = `<div class="cnm-empty">Scanning…</div>`;
        setStatus("");
        try {
            const res = await fetch("/custom_node_manager/scan", { cache: "no-store" });
            const data = await res.json();
            if (!data.success) throw new Error(data.error || "scan failed");
            nodes = data.nodes || [];
            _listSource = `scanned · ${data.updated || ""}`;
        } catch (e) {
            if (_serverRestarting || _isNetworkError(e)) {
                list.innerHTML = `
                    <div class="cnm-empty cnm-empty-info">${escapeHtml(_t("restarting_msg"))}</div>
                    <div class="cnm-restart-progress-bar">
                        <div class="cnm-restart-progress-fill"></div>
                    </div>
                `;
            } else {
                list.innerHTML = `<div class="cnm-empty cnm-error">Error: ${escapeHtml(e.message)}</div>`;
            }
            if (refreshBtn) refreshBtn.disabled = false;
            return;
        }
    }

    _allNodes = nodes;
    applyFilterAndRender();
    if (refreshBtn) refreshBtn.disabled = false;
}

async function loadUpdates() {
    try {
        const res = await fetch("/custom_node_manager/updates", { cache: "no-store" });
        const data = await res.json();
        if (!data.success) return;
        _updates = data.updates || {};
        _updatesCheckedAt = data.checked_at;
        _updatesChecking = !!data.checking;
    } catch (e) { }
    _refreshTopbarUpdates();
}

async function triggerCheckUpdates() {
    const btn = document.getElementById("cnm-check-btn");
    if (btn) btn.disabled = true;
    try {
        const res = await _authedFetch("/custom_node_manager/check_updates", {
            method: "POST",
            cache: "no-store",
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error || "check failed");
        _updatesChecking = true;
        renderUpdatesChip();
        startUpdatesPolling();
    } catch (e) {
        console.error("🦊 check_updates failed:", e);
    } finally {
        if (btn) btn.disabled = false;
    }
}

function maybeAutoCheckUpdates() {
    const TTL_MS = 6 * 60 * 60 * 1000;
    const ts = _updatesCheckedAt ? Date.parse(_updatesCheckedAt) : 0;
    const stale = !ts || (Date.now() - ts > TTL_MS);

    if (_updatesChecking) {
        startUpdatesPolling();
        return;
    }
    if (stale && _allNodes.length) {
        triggerCheckUpdates();
    }
}

function startUpdatesPolling() {
    if (_updatesPollTimer) return;

    let attempts = 0;
    const maxAttempts = 300;

    _updatesPollTimer = setInterval(async () => {
        attempts++;
        await loadUpdates();
        applyFilterAndRender();
        renderUpdatesChip();

        const done = !_updatesChecking || attempts >= maxAttempts;
        if (done) {
            clearInterval(_updatesPollTimer);
            _updatesPollTimer = null;
            applyFilterAndRender();
            renderUpdatesChip();
        }
    }, 1000);
}

function renderUpdatesChip() {
    const chip = document.getElementById("cnm-updates-chip");
    if (!chip) return;

    if (_updatesChecking) {
        chip.style.display = "inline-flex";
        chip.textContent = "⏳ " + _t("updates_checking");
        chip.classList.add("cnm-updates-chip-checking");
        chip.classList.remove("cnm-updates-chip-active");
        return;
    }

    const count = Object.values(_updates).filter((u) => u && u.has_update).length;
    if (count === 0) {
        chip.style.display = "none";
        return;
    }

    chip.style.display = "inline-flex";
    chip.textContent = `⬆ ${count} update${count === 1 ? "" : "s"}`;
    chip.title = _t("updates_chip_tip");
    chip.classList.remove("cnm-updates-chip-checking");
    if (_filterHasUpdate) {
        chip.classList.add("cnm-updates-chip-active");
    } else {
        chip.classList.remove("cnm-updates-chip-active");
    }
}

function _getCurrentLangCode() {
    const override = _getLocaleOverride();
    if (override && override !== "auto") {
        return override.toUpperCase();
    }
    return _detectLocale().toUpperCase();
}

function _updateLangCode() {
    const el = document.getElementById("cnm-lang-code");
    if (el) el.textContent = _getCurrentLangCode();
}

function openLanguagePicker() {
    const current = _getLocaleOverride();

    const { overlay, body, footer } = _buildDialogShell({
        title: _t("language_label"),
        onClose: () => close(),
    });

    const listWrap = document.createElement("div");
    listWrap.className = "cnm-lang-list";

    for (const lang of LANGUAGES) {
        const row = document.createElement("div");
        row.className = "cnm-lang-row";
        if (lang.value === current) row.classList.add("cnm-lang-row-current");

        const nameEl = document.createElement("span");
        nameEl.className = "cnm-lang-name";
        nameEl.textContent = lang.label;
        row.appendChild(nameEl);

        if (lang.value === current) {
            const mark = document.createElement("span");
            mark.className = "cnm-lang-mark";
            mark.textContent = "✓";
            row.appendChild(mark);
        }

        row.onclick = () => {
            _setSettingValue("CustomNodeManager.Locale", lang.value);
            close();
            _retranslateUI();
            _updateLangCode();
        };

        listWrap.appendChild(row);
    }

    body.appendChild(listWrap);

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "cnm-btn";
    cancelBtn.textContent = "Close";
    cancelBtn.style.display = "none";
    footer.appendChild(cancelBtn);

    const close = () => {
        overlay.remove();
    };

    overlay.onclick = (e) => { if (e.target === overlay) close(); };
}

function _retranslateUI() {
    const allNodesBtn = document.getElementById("cnm-all-nodes-btn");
    if (allNodesBtn) {
        allNodesBtn.textContent = "📂 " + _t("all_nodes_btn");
        allNodesBtn.title = _t("all_nodes_tip");
    }

    const checkBtn = document.getElementById("cnm-check-btn");
    if (checkBtn) {
        checkBtn.textContent = "⬆ " + _t("check_updates_btn");
        checkBtn.title = _t("check_updates_btn_tip");
    }

    const searchInput = document.querySelector(".cnm-search");
    if (searchInput) {
        searchInput.placeholder = "🔍 search…";
    }

    const langBtn = document.getElementById("cnm-lang-btn");
    if (langBtn) {
        langBtn.title = _t("language_btn_tip");
    }

    _updateLangCode();

    const vramBtn = document.getElementById("cnm-topbar-vram");
    if (vramBtn) vramBtn.title = _t("clean_vram_tip");

    _refreshTopbarUpdates();

    applyFilterAndRender();
}

function renderSelectBar() {
    const bar = document.getElementById("cnm-select-bar");
    if (!bar) return;

    if (!_filterHasUpdate) {
        bar.style.display = "none";
        bar.innerHTML = "";
        return;
    }

    bar.style.display = "flex";
    bar.innerHTML = "";

    const visible = filterNodes(_allNodes, _query);
    const visibleFolders = visible.map((n) => n.folder);
    const allSelected =
        visibleFolders.length > 0 &&
        visibleFolders.every((f) => _selected.has(f));

    const selectAllBtn = document.createElement("button");
    selectAllBtn.className = "cnm-btn cnm-btn-small";
    const label = allSelected ? _t("deselect_all") : _t("select_all");
    selectAllBtn.textContent = `${label} (${visibleFolders.length})`;
    selectAllBtn.disabled = visibleFolders.length === 0;
    selectAllBtn.onclick = () => {
        if (allSelected) {
            for (const f of visibleFolders) _selected.delete(f);
        } else {
            for (const f of visibleFolders) _selected.add(f);
        }
        applyFilterAndRender();
    };
    bar.appendChild(selectAllBtn);

    const counter = document.createElement("span");
    counter.className = "cnm-select-counter";
    counter.textContent = _tf("selected_count", { n: _selected.size });
    bar.appendChild(counter);

    const spacer = document.createElement("div");
    spacer.style.flex = "1 1 auto";
    bar.appendChild(spacer);

    const updateBtn = document.createElement("button");
    updateBtn.className = "cnm-btn cnm-btn-primary cnm-btn-small";
    updateBtn.textContent = _tf("update_selected", { n: _selected.size });
    updateBtn.disabled = _selected.size === 0;
    updateBtn.onclick = runBatchUpdate;
    bar.appendChild(updateBtn);

    const clearBtn = document.createElement("button");
    clearBtn.className = "cnm-btn cnm-btn-small";
    clearBtn.textContent = _t("clear_selection");
    clearBtn.disabled = _selected.size === 0;
    clearBtn.onclick = () => {
        _selected.clear();
        applyFilterAndRender();
    };
    bar.appendChild(clearBtn);
}

function resetToAllNodes() {
    _filterHasUpdate = false;
    _selected.clear();
    _query = "";

    const si = document.querySelector(".cnm-search");
    const sc = document.querySelector(".cnm-search-clear");
    if (si) si.value = "";
    if (sc) sc.style.display = "none";

    const refreshBtn = document.querySelector(".cnm-toolbar .cnm-btn:not(.cnm-btn-primary)");
    loadNodes(refreshBtn, { preferCache: true });
}

function updateAllNodesBtn() {
    const btn = document.getElementById("cnm-all-nodes-btn");
    if (!btn) return;

    const hasFilter = _filterHasUpdate || (_query && _query.trim().length > 0);
    if (hasFilter) {
        btn.classList.add("cnm-btn-primary");
    } else {
        btn.classList.remove("cnm-btn-primary");
    }
}

function _fuzzyMatch(haystack, needle) {
    if (needle.length === 0) return true;
    if (needle.length > haystack.length) return false;

    let hi = 0;
    for (let ni = 0; ni < needle.length; ni++) {
        const ch = needle[ni];
        hi = haystack.indexOf(ch, hi);
        if (hi === -1) return false;
        hi++;
    }
    return true;
}

function _exactHit(fields, token) {
    for (const f of fields) {
        if (f && f.includes(token)) return true;
    }
    return false;
}

function filterNodes(nodes, query) {
    let result = nodes;

    if (_filterHasUpdate) {
        result = result.filter((n) => {
            const u = _updates[n.folder];
            return u && u.has_update;
        });
    }

    const q = (query || "").trim().toLowerCase();
    if (!q) return result;

    const tokens = q.split(/\s+/).filter(Boolean);
    const includes = tokens.filter((t) => !t.startsWith("-"));
    const excludes = tokens.filter((t) => t.startsWith("-")).map((t) => t.slice(1)).filter(Boolean);

    return result.filter((n) => {
        const folderLower = (n.folder || "").toLowerCase();
        const nameLower = (n.name || "").toLowerCase();
        const descLower = (n.description || "").toLowerCase();
        const urlLower = (n.git_url || "").toLowerCase();

        const allFields = [folderLower, nameLower, descLower, urlLower];
        const shortFields = [folderLower, nameLower];

        for (const t of excludes) {
            if (_exactHit(allFields, t)) return false;
        }

        for (const t of includes) {
            if (_exactHit(allFields, t)) continue;

            if (t.length >= 3) {
                let fuzzy = false;
                for (const f of shortFields) {
                    if (f && _fuzzyMatch(f, t)) {
                        fuzzy = true;
                        break;
                    }
                }
                if (fuzzy) continue;
            }

            return false;
        }

        return true;
    });
}

function applyFilterAndRender() {
    const list = document.getElementById("cnm-list");
    if (!list) return;

    const updCount = Object.values(_updates).filter((u) => u && u.has_update).length;
    if (_filterHasUpdate && updCount === 0) {
        _filterHasUpdate = false;
        _selected.clear();
    }

    const filtered = filterNodes(_allNodes, _query);
    renderNodes(list, filtered);
    renderUpdatesChip();
    renderSelectBar();
    updateAllNodesBtn();

    const total = _allNodes.length;
    const shown = filtered.length;
    const counter = (_query.trim() || _filterHasUpdate) ? `${shown} / ${total}` : `${total}`;
    setStatus(_listSource, `${counter} nodes`);
}

function setStatus(source, counter) {
    const el = document.querySelector(".cnm-status");
    if (!el) return;

    if (!source && !counter) {
        el.textContent = "";
        return;
    }
    if (!source) {
        el.textContent = counter;
        return;
    }
    if (!counter) {
        el.textContent = source;
        return;
    }
    el.textContent = `${source}\n${counter}`;
}

function renderNodes(list, nodes) {
    list.innerHTML = "";
    if (!nodes.length) {
        const msg = _query.trim()
            ? `No nodes match “${escapeHtml(_query)}”.`
            : `No nodes found in custom_nodes.`;
        list.innerHTML = `<div class="cnm-empty">${msg}</div>`;
        return;
    }

    nodes.sort((a, b) => {
        if (a.is_node !== b.is_node) return a.is_node ? -1 : 1;
        return (a.folder || "").localeCompare(b.folder || "");
    });

    for (const node of nodes) {
        list.appendChild(renderNodeRow(node));
    }
}

function renderNodeRow(node) {
    const row = document.createElement("div");
    row.className = "cnm-row";
    if (!node.is_node) row.classList.add("cnm-row-warn");

    const upd = _updates[node.folder];
    if (upd && upd.has_update) row.classList.add("cnm-row-has-update");

    const head = document.createElement("div");
    head.className = "cnm-row-head";

    if (_filterHasUpdate) {
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "cnm-row-check";
        checkbox.checked = _selected.has(node.folder);
        checkbox.onclick = (e) => {
            e.stopPropagation();
            if (checkbox.checked) {
                _selected.add(node.folder);
            } else {
                _selected.delete(node.folder);
            }
            renderSelectBar();
        };
        head.appendChild(checkbox);
    }

    const title = document.createElement("div");
    title.className = "cnm-row-title";
    title.textContent = node.folder;

    const badges = document.createElement("div");
    badges.className = "cnm-badges";

    if (node.version) {
        badges.appendChild(versionBadge(
            node.version,
            node.version_source,
            node.version_conflicts
        ));
    }
    if (node.branch) badges.appendChild(badge(node.branch, "branch"));
    if (node.commit_short) badges.appendChild(badge(node.commit_short, "commit"));

    if (upd && upd.has_update) {
        const updBadge = badge("↑ update", "update");
        updBadge.title = upd.remote_commit_short
            ? _tf("update_available_tip", { ref: upd.remote_commit_short })
            : "Update available";
        badges.appendChild(updBadge);
    }
    if (node.dirty) badges.appendChild(badge("dirty", "warn"));
    if (node.stash_count > 0) {
        const stashBadge = badge(`stashed ×${node.stash_count}`, "warn");
        stashBadge.classList.add("cnm-badge-clickable");
        stashBadge.title = _t("stash_tip");
        stashBadge.onclick = (e) => {
            e.stopPropagation();
            openStashPicker(node);
        };
        badges.appendChild(stashBadge);
    }
    if (!node.is_node && !node.git_url) {
        const nnBadge = badge(_t("badge_not_a_node"), "error");
        nnBadge.title = "Folder does not look like a ComfyUI node and has no git remote";
        badges.appendChild(nnBadge);
    }
    if (!node.git_url) {
        const ngBadge = badge(_t("badge_no_git"), "error");
        ngBadge.title = "Node has no git remote — install was not done via git clone";
        badges.appendChild(ngBadge);
    }

    head.appendChild(title);
    head.appendChild(badges);
    row.appendChild(head);

    const meta = document.createElement("div");
    meta.className = "cnm-row-meta";
    if (node.git_url) {
        const a = document.createElement("a");
        a.href = node.git_url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = node.git_url;
        a.className = "cnm-link";
        meta.appendChild(a);
    } else {
        const span = document.createElement("span");
        span.textContent = "no git remote";
        span.className = "cnm-muted";
        meta.appendChild(span);

        if (node.detected_git_url) {
            const br = document.createElement("div");
            br.style.marginTop = "2px";

            const label = document.createElement("span");
            label.className = "cnm-muted";
            label.textContent = "detected: ";
            br.appendChild(label);

            const a = document.createElement("a");
            a.href = node.detected_git_url;
            a.target = "_blank";
            a.rel = "noopener";
            a.textContent = node.detected_git_url;
            a.className = "cnm-link";
            br.appendChild(a);

            meta.appendChild(br);
        }
    }
    row.appendChild(meta);

    if (node.description) {
        const desc = document.createElement("div");
        desc.className = "cnm-row-desc";
        desc.textContent = node.description;
        row.appendChild(desc);
    }

    const actions = document.createElement("div");
    actions.className = "cnm-actions";

    if (node.git_url) {
        const switchBtn = document.createElement("button");
        switchBtn.className = "cnm-btn cnm-btn-primary";
        switchBtn.textContent = "Switch Version";
        switchBtn.title = _t("switch_version_tip");
        switchBtn.onclick = () => askAndSwitchVersion(node);
        actions.appendChild(switchBtn);
    } else if (node.is_node) {
        const attachBtn = document.createElement("button");
        attachBtn.className = "cnm-btn cnm-btn-primary";
        attachBtn.textContent = _t("attach_remote_btn");
        attachBtn.title = _t("attach_remote_tip");
        attachBtn.onclick = () => askAttachRemote(node);
        actions.appendChild(attachBtn);
    }

    const removeBtn = document.createElement("button");
    removeBtn.className = "cnm-btn cnm-btn-danger";
    removeBtn.textContent = "Remove";
    removeBtn.disabled = !node.is_node;
    removeBtn.onclick = () => confirmAndRemove(node);
    actions.appendChild(removeBtn);

    row.appendChild(actions);
    return row;
}

function badge(text, kind) {
    const b = document.createElement("span");
    b.className = `cnm-badge cnm-badge-${kind}`;
    b.textContent = text;
    return b;
}

function versionBadge(version, source, conflicts) {
    const b = document.createElement("span");
    b.className = "cnm-badge cnm-badge-version";

    const verEl = document.createElement("span");
    verEl.className = "cnm-badge-version-text";
    verEl.textContent = version;
    b.appendChild(verEl);

    if (source) {
        const sep = document.createElement("span");
        sep.className = "cnm-badge-source";
        sep.textContent = " · " + source;
        b.appendChild(sep);
    }

    const lines = [];
    if (source) lines.push(`Version source: ${source}`);
    if (conflicts && conflicts.length) {
        lines.push("Also found:");
        for (const c of conflicts) {
            lines.push(`  ${c.source}: ${c.version}`);
        }
    }
    if (lines.length) b.title = lines.join("\n");

    return b;
}

async function installFromUrl() {
    const res = await cnmPrompt({
        title: "Install from Git URL",
        message: _t("install_message"),
        fields: [
            {
                id: "url",
                label: "Git URL",
                placeholder: "https://github.com/owner/repo",
                required: true,
                autofocus: true,
            },
            {
                id: "version",
                label: "Version (optional)",
                placeholder: "tag / branch / commit",
            },
        ],
        okText: "Install",
    });
    if (!res) return;

    await runTask({
        url: "/custom_node_manager/install",
        body: { git_url: res.url.trim(), version: (res.version || "").trim() || null },
        title: `Installing ${res.url.trim()}`,
    });
}

async function askAndSwitchVersion(node) {
    const versions = await _fetchVersions(node.folder);

    if (!versions || !versions.current) {
        await cnmAlert({
            title: _t("versions_failed_title"),
            message: _t("versions_failed_msg"),
            danger: true,
        });
        return;
    }

    const choice = await cnmVersionPicker({
        title: `Switch Version — ${node.folder}`,
        branch: versions.current.branch,
        currentTag: versions.current.tag,
        tags: versions.tags || [],
        source: versions.source || "local",
    });
    if (!choice) return;

    if (choice.kind === "pull") {
        const upd = _updates[node.folder];
        if (upd && upd.has_update === false) {
            cnmToast(_t("preview_already_up_to_date"), "info");
            return;
        }

        const proceed = await _askUpdatePreview(node);
        if (!proceed) return;

        await runTask({
            url: "/custom_node_manager/update",
            body: { folder: node.folder, version: null },
            title: `Pull latest — ${node.folder}`,
            onSuccess: () => {
                delete _updates[node.folder];
                applyFilterAndRender();
            },
        });
    } else {
        await runTask({
            url: "/custom_node_manager/update",
            body: { folder: node.folder, version: choice.ref },
            title: `Checkout ${node.folder} → ${choice.ref}`,
        });
    }
}

async function _askUpdatePreview(node) {
    let preview = null;
    try {
        const res = await fetch(
            `/custom_node_manager/preview_update/${encodeURIComponent(node.folder)}`,
            { cache: "no-store" }
        );
        if (res.ok) {
            const data = await res.json();
            if (data.success) preview = data;
        }
    } catch (e) {
        console.warn("🦊 preview failed, proceeding without it:", e);
    }

    if (!preview) return true;

    if (!preview.commits || preview.commits.length === 0) {
        return true;
    }

    return await cnmUpdatePreview({
        folder: node.folder,
        preview,
    });
}

async function askAttachRemote(node) {
    const prefill = node.detected_git_url || "";
    const res = await cnmPrompt({
        title: _t("attach_remote_title") + ` — ${node.folder}`,
        message: _t("attach_remote_msg"),
        fields: [
            {
                id: "git_url",
                label: "Git URL",
                placeholder: "https://github.com/owner/repo",
                required: true,
                autofocus: true,
                value: prefill,
            },
        ],
        okText: _t("attach_remote_ok"),
    });
    if (!res) return;

    const git_url = res.git_url.trim();
    try {
        const resp = await _authedFetch("/custom_node_manager/attach_remote", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ folder: node.folder, git_url }),
            cache: "no-store",
        });
        const raw = await resp.text();
        let data;
        try {
            data = JSON.parse(raw);
        } catch (e) {
            throw new Error(`Non-JSON response: ${raw.slice(0, 200)}`);
        }
        if (!data.success) throw new Error(data.error || "attach failed");

        await cnmAlert({
            title: _t("attach_remote_success_title"),
            message: _tf("attach_remote_success_msg", {
                branch: data.branch || "?",
                changed: data.changed_files ?? 0,
            }),
        });

        const ok = await refreshOneNode(node.folder);
        if (!ok) {
            const refreshBtn = document.querySelector(".cnm-toolbar .cnm-btn:not(.cnm-btn-primary)");
            if (refreshBtn) loadNodes(refreshBtn, { preferCache: false });
        } else {
            applyFilterAndRender();
        }
    } catch (e) {
        await cnmAlert({
            title: _t("attach_remote_failed_title"),
            message: String(e.message || e),
            danger: true,
        });
    }
}

async function confirmAndRemove(node) {
    const ok = await cnmConfirm({
        title: `Remove ${node.folder}?`,
        message: _t("remove_message"),
        okText: "Remove",
        danger: true,
    });
    if (!ok) return;

    await runTask({
        url: "/custom_node_manager/remove",
        body: { folder: node.folder },
        title: `Removing ${node.folder}`,
    });
}

async function runBatchUpdate() {
    const folders = Array.from(_selected).sort();
    if (!folders.length) return;

    const ok = await cnmConfirm({
        title: _tf("batch_update_confirm_title", { n: folders.length }),
        message: _t("batch_update_confirm_msg") + "\n\n" + folders.join("\n"),
        okText: _t("batch_update_ok"),
    });
    if (!ok) return;

    try {
        const res = await _authedFetch("/custom_node_manager/batch_update", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ folders }),
            cache: "no-store",
        });
        const raw = await res.text();
        let data;
        try {
            data = JSON.parse(raw);
        } catch (e) {
            throw new Error(`Non-JSON response: ${raw.slice(0, 200)}`);
        }
        if (!data.success) throw new Error(data.error || "batch failed");

        showTaskPanel(
            `Batch update (${folders.length})`,
            data.task_id,
            {
                onSuccess: (task) => {
                    const r = (task && task.result) || {};
                    const results = r.results || [];
                    for (const item of results) {
                        if (item && item.ok && item.folder) {
                            delete _updates[item.folder];
                        }
                    }
                    applyFilterAndRender();
                },
            }
        );
    } catch (e) {
        await cnmAlert({
            title: _t("task_failed_title"),
            message: String(e.message || e),
            danger: true,
        });
    }
}

async function _fetchVersions(folder) {
    try {
        const res = await fetch(
            `/custom_node_manager/versions_remote/${encodeURIComponent(folder)}`,
            { cache: "no-store" }
        );
        if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.tags) && data.tags.length > 0) {
                return {
                    source: "github",
                    rate_limit_remaining: data.rate_limit_remaining,
                    has_token: data.has_token,
                    current: { branch: null, tag: null },
                    tags: data.tags.map((t) => ({
                        ref: t.ref,
                        date: "",
                        commit: t.commit || "",
                    })),
                };
            }
            if (data && data.error) {
                console.warn("🦊 GitHub API:", data.error,
                    data.rate_limit_remaining != null
                        ? `(rate: ${data.rate_limit_remaining})`
                        : "");
            }
        }
    } catch (e) {
        console.warn("🦊 GitHub API недоступен, fallback на локальные теги");
    }

    try {
        const res = await fetch(
            `/custom_node_manager/versions/${encodeURIComponent(folder)}`,
            { cache: "no-store" }
        );
        if (!res.ok) return null;
        const data = await res.json();
        if (!data.success) return null;
        data.source = "local";
        return data;
    } catch (e) {
        return null;
    }
}

async function _fetchStashes(folder) {
    try {
        const res = await fetch(
            `/custom_node_manager/stashes/${encodeURIComponent(folder)}`,
            { cache: "no-store" }
        );
        if (!res.ok) return null;
        const data = await res.json();
        return data.success ? (data.stashes || []) : null;
    } catch (e) {
        return null;
    }
}

async function refreshOneNode(folder) {
    try {
        const res = await _authedFetch("/custom_node_manager/refresh_node", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ folder }),
            cache: "no-store",
        });
        const data = await res.json();
        if (!data.success || !data.nodes || !data.nodes.length) {
            return false;
        }

        const fresh = data.nodes[0];
        const idx = _allNodes.findIndex((n) => n.folder === folder);
        if (idx !== -1) {
            _allNodes[idx] = fresh;
        }
        return true;
    } catch (e) {
        console.warn("🦊 refreshOneNode failed:", e);
        return false;
    }
}

async function openStashPicker(node) {
    const stashes = await _fetchStashes(node.folder);
    if (stashes === null) {
        await cnmAlert({
            title: _t("stash_fetch_failed_title"),
            message: _t("stash_fetch_failed_msg"),
            danger: true,
        });
        return;
    }
    if (!stashes.length) {
        await cnmAlert({
            title: _t("stash_picker_title"),
            message: _t("stash_empty"),
        });
        return;
    }

    const result = await cnmStashPicker({
        folder: node.folder,
        stashes,
    });

    if (result && result.changed) {
        const ok = await refreshOneNode(node.folder);
        if (!ok) {
            const live = _allNodes.find((n) => n.folder === node.folder);
            if (live) {
                live.stash_count = result.stashCount;
            }
        }
        applyFilterAndRender();
    }
}

function cnmUpdatePreview({ folder, preview }) {
    return new Promise((resolve) => {
        const { overlay, body, footer } = _buildDialogShell({
            title: _tf("preview_title", { folder }),
            onClose: () => close(false),
        });

        if (preview.dirty) {
            const warn = document.createElement("div");
            warn.className = "cnm-preview-warning";
            warn.textContent = _t("preview_dirty_warning");
            body.appendChild(warn);
        }

        const commitsHeader = document.createElement("div");
        commitsHeader.className = "cnm-preview-section-title";
        commitsHeader.textContent = _tf("preview_commits_header", {
            n: preview.total_commits,
        });
        body.appendChild(commitsHeader);

        const commitsWrap = document.createElement("div");
        commitsWrap.className = "cnm-preview-commits";
        for (const c of preview.commits) {
            const row = document.createElement("div");
            row.className = "cnm-preview-commit";

            const sha = document.createElement("span");
            sha.className = "cnm-preview-sha";
            sha.textContent = c.sha;
            row.appendChild(sha);

            const sep = document.createElement("span");
            sep.className = "cnm-preview-sep";
            sep.textContent = " · ";
            row.appendChild(sep);

            const subj = document.createElement("span");
            subj.className = "cnm-preview-subject";
            subj.textContent = c.subject;
            subj.title = c.subject;
            row.appendChild(subj);

            commitsWrap.appendChild(row);
        }

        if (preview.more_commits > 0) {
            const more = document.createElement("div");
            more.className = "cnm-preview-more";
            more.textContent = _tf("preview_more_commits", { n: preview.more_commits });
            commitsWrap.appendChild(more);
        }
        body.appendChild(commitsWrap);

        if (preview.files_changed > 0) {
            const stats = document.createElement("div");
            stats.className = "cnm-preview-stats";
            stats.textContent = _tf("preview_stats", {
                files: preview.files_changed,
                ins: preview.insertions,
                del: preview.deletions,
            });
            body.appendChild(stats);

            if (preview.files && preview.files.length) {
                const filesWrap = document.createElement("div");
                filesWrap.className = "cnm-preview-files";
                for (const f of preview.files) {
                    const row = document.createElement("div");
                    row.className = "cnm-preview-file";

                    const path = document.createElement("span");
                    path.className = "cnm-preview-path";
                    path.textContent = f.path;
                    path.title = f.path;
                    row.appendChild(path);

                    const nums = document.createElement("span");
                    nums.className = "cnm-preview-nums";

                    const ins = document.createElement("span");
                    ins.className = "cnm-stash-ins";
                    ins.textContent = `+${f.insertions}`;
                    nums.appendChild(ins);

                    nums.appendChild(document.createTextNode(" "));

                    const del = document.createElement("span");
                    del.className = "cnm-stash-del";
                    del.textContent = `−${f.deletions}`;
                    nums.appendChild(del);

                    row.appendChild(nums);
                    filesWrap.appendChild(row);
                }
                body.appendChild(filesWrap);

                if (preview.files_changed > preview.files.length) {
                    const more = document.createElement("div");
                    more.className = "cnm-preview-more";
                    more.textContent = _tf("preview_more_files", {
                        n: preview.files_changed - preview.files.length,
                    });
                    body.appendChild(more);
                }
            }
        }

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "cnm-btn";
        cancelBtn.textContent = "Cancel";

        const okBtn = document.createElement("button");
        okBtn.className = "cnm-btn cnm-btn-primary";
        okBtn.textContent = _t("preview_update_btn");

        footer.appendChild(cancelBtn);
        footer.appendChild(okBtn);

        const close = (result) => {
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
            resolve(result);
        };

        const onKey = (e) => {
            if (e.key === "Escape") {
                e.preventDefault(); e.stopPropagation();
                close(false);
            } else if (e.key === "Enter") {
                e.preventDefault(); e.stopPropagation();
                close(true);
            }
        };

        cancelBtn.onclick = () => close(false);
        okBtn.onclick = () => close(true);
        document.addEventListener("keydown", onKey, true);

        requestAnimationFrame(() => okBtn.focus());
    });
}

function cnmStashPicker({ folder, stashes }) {
    return new Promise((resolve) => {
        let currentStashes = [...stashes];
        let didChange = false;

        const { overlay, body, footer } = _buildDialogShell({
            title: `${_t("stash_picker_title")} — ${folder}`,
            onClose: () => close(),
        });

        const hint = document.createElement("div");
        hint.className = "cnm-pop-message";
        hint.textContent = _t("stash_picker_hint");
        body.appendChild(hint);

        const listWrap = document.createElement("div");
        listWrap.className = "cnm-ver-list";
        body.appendChild(listWrap);

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "cnm-btn";
        cancelBtn.textContent = "Close";
        cancelBtn.style.display = "none";
        footer.appendChild(cancelBtn);

        const close = () => {
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
            resolve({ changed: didChange, stashCount: currentStashes.length });
        };

        const onKey = (e) => {
            if (e.key === "Escape") {
                e.preventDefault(); e.stopPropagation();
                close();
            }
        };

        const renderList = () => {
            listWrap.innerHTML = "";

            if (!currentStashes.length) {
                const empty = document.createElement("div");
                empty.className = "cnm-empty";
                empty.style.padding = "20px 0";
                empty.textContent = _t("stash_empty");
                listWrap.appendChild(empty);
                setTimeout(close, 400);
                return;
            }

            for (const st of currentStashes) {
                listWrap.appendChild(renderStashRow(st));
            }
        };

        const renderStashRow = (st) => {
            const row = document.createElement("div");
            row.className = "cnm-stash-row";

            const info = document.createElement("div");
            info.className = "cnm-stash-info";

            const headLine = document.createElement("div");
            headLine.className = "cnm-stash-head";

            const refEl = document.createElement("span");
            refEl.className = "cnm-stash-ref";
            refEl.textContent = st.ref;
            headLine.appendChild(refEl);

            if (st.date) {
                const sep = document.createElement("span");
                sep.className = "cnm-stash-sep";
                sep.textContent = " · ";
                headLine.appendChild(sep);

                const dateEl = document.createElement("span");
                dateEl.className = "cnm-stash-date";
                dateEl.textContent = st.date;
                headLine.appendChild(dateEl);
            }
            info.appendChild(headLine);

            const base = st.base || {};
            if (base.tag || base.commit_short || base.subject) {
                const baseLine = document.createElement("div");
                baseLine.className = "cnm-stash-base";

                const refLabel = base.tag ? base.tag : (base.commit_short || "");
                const labelText = _tf("stash_was_at", { ref: refLabel });

                const labelEl = document.createElement("span");
                labelEl.className = "cnm-stash-base-label";
                labelEl.textContent = labelText;
                baseLine.appendChild(labelEl);

                if (base.subject) {
                    const sep2 = document.createElement("span");
                    sep2.className = "cnm-stash-sep";
                    sep2.textContent = " · ";
                    baseLine.appendChild(sep2);

                    const subjEl = document.createElement("span");
                    subjEl.className = "cnm-stash-base-subject";
                    subjEl.textContent = base.subject;
                    subjEl.title = base.subject;
                    baseLine.appendChild(subjEl);
                }
                info.appendChild(baseLine);
            }

            const statsLine = document.createElement("div");
            statsLine.className = "cnm-stash-stats";

            const n = st.files_changed || (st.files || []).length || 0;
            const nLabel = document.createElement("span");
            nLabel.textContent = _tf("stash_files_changed", { n });
            statsLine.appendChild(nLabel);

            if (st.insertions || st.deletions) {
                const sep = document.createElement("span");
                sep.className = "cnm-stash-sep";
                sep.textContent = "  ·  ";
                statsLine.appendChild(sep);

                if (st.insertions) {
                    const ins = document.createElement("span");
                    ins.className = "cnm-stash-ins";
                    ins.textContent = `+${st.insertions}`;
                    statsLine.appendChild(ins);
                }
                if (st.insertions && st.deletions) {
                    const sp = document.createElement("span");
                    sp.textContent = " ";
                    statsLine.appendChild(sp);
                }
                if (st.deletions) {
                    const del = document.createElement("span");
                    del.className = "cnm-stash-del";
                    del.textContent = `−${st.deletions}`;
                    statsLine.appendChild(del);
                }
            }
            info.appendChild(statsLine);

            const files = st.files || [];
            if (files.length) {
                const filesWrap = document.createElement("div");
                filesWrap.className = "cnm-stash-files";
                const SHOW_LIMIT = 10;
                let expanded = false;

                const renderFiles = () => {
                    filesWrap.innerHTML = "";
                    const limit = expanded ? files.length : Math.min(SHOW_LIMIT, files.length);

                    for (let i = 0; i < limit; i++) {
                        filesWrap.appendChild(makeFileRow(files[i]));
                    }

                    if (files.length > SHOW_LIMIT) {
                        const toggle = document.createElement("button");
                        toggle.className = "cnm-stash-toggle";
                        if (expanded) {
                            toggle.textContent = _t("stash_show_less");
                        } else {
                            toggle.textContent =
                                _tf("stash_and_more", { n: files.length - SHOW_LIMIT }) +
                                "  [ " + _t("stash_show_all") + " ]";
                        }
                        toggle.onclick = () => {
                            expanded = !expanded;
                            renderFiles();
                        };
                        filesWrap.appendChild(toggle);
                    }
                };
                renderFiles();
                info.appendChild(filesWrap);
            }

            row.appendChild(info);

            const actions = document.createElement("div");
            actions.className = "cnm-stash-actions";

            const restoreBtn = document.createElement("button");
            restoreBtn.className = "cnm-btn cnm-btn-primary cnm-btn-small";
            restoreBtn.textContent = _t("stash_restore_btn");

            const dropBtn = document.createElement("button");
            dropBtn.className = "cnm-btn cnm-btn-danger cnm-btn-small";
            dropBtn.textContent = _t("stash_drop_btn");

            restoreBtn.onclick = async () => {
                restoreBtn.disabled = true;
                dropBtn.disabled = true;
                restoreBtn.textContent = "…";
                try {
                    const res = await _authedFetch("/custom_node_manager/stash/pop", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ folder, ref: st.ref }),
                        cache: "no-store",
                    });
                    const data = await res.json();
                    if (!data.success) throw new Error(data.error || "pop failed");

                    didChange = true;
                    const fresh = await _fetchStashes(folder);
                    currentStashes = fresh || [];
                    renderList();
                } catch (e) {
                    restoreBtn.disabled = false;
                    dropBtn.disabled = false;
                    restoreBtn.textContent = _t("stash_restore_btn");
                    await cnmAlert({
                        title: _t("stash_pop_failed_title"),
                        message: String(e.message || e),
                        danger: true,
                    });
                }
            };

            dropBtn.onclick = async () => {
                const ok = await cnmConfirm({
                    title: `${_t("stash_drop_btn")} ${st.ref}?`,
                    message: st.message || "",
                    okText: _t("stash_drop_btn"),
                    danger: true,
                });
                if (!ok) return;

                restoreBtn.disabled = true;
                dropBtn.disabled = true;
                dropBtn.textContent = "…";
                try {
                    const res = await _authedFetch("/custom_node_manager/stash/drop", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ folder, ref: st.ref }),
                        cache: "no-store",
                    });
                    const data = await res.json();
                    if (!data.success) throw new Error(data.error || "drop failed");

                    didChange = true;
                    const fresh = await _fetchStashes(folder);
                    currentStashes = fresh || [];
                    renderList();
                } catch (e) {
                    restoreBtn.disabled = false;
                    dropBtn.disabled = false;
                    dropBtn.textContent = _t("stash_drop_btn");
                    await cnmAlert({
                        title: _t("stash_drop_failed_title"),
                        message: String(e.message || e),
                        danger: true,
                    });
                }
            };

            actions.appendChild(restoreBtn);
            actions.appendChild(dropBtn);
            row.appendChild(actions);

            return row;
        };

        overlay.onclick = (e) => { if (e.target === overlay) close(); };
        document.addEventListener("keydown", onKey, true);

        renderList();
    });
}

async function runTask({ url, body, title, onSuccess }) {
    let taskId;
    console.log("🦊 CNM runTask →", "POST", url, body);

    try {
        const res = await _authedFetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            cache: "no-store",
        });

        const raw = await res.text();

        if (!res.ok) {
            throw new Error(`HTTP ${res.status} — ${raw.slice(0, 200)}`);
        }

        let data;
        try {
            data = JSON.parse(raw);
        } catch (e) {
            throw new Error(`Non-JSON response: ${raw.slice(0, 200)}`);
        }

        if (!data.success) throw new Error(data.error || "request failed");
        taskId = data.task_id;
    } catch (e) {
        console.error("🦊 CNM runTask error:", e);
        await cnmAlert({
            title: _t("task_failed_title"),
            message: e.message,
            danger: true,
        });
        return;
    }

    showTaskPanel(title, taskId, { onSuccess });
}

function showTaskPanel(title, taskId, opts = {}) {
    const { onSuccess } = opts;

    if (!taskId) {
        console.error("🦊 Task ID is undefined, cannot poll task.");
        cnmAlert({ title: "Error", message: "Task ID is missing from server response.", danger: true });
        return;
    }

    let panel = document.getElementById("cnm-task-panel");
    if (!panel) {
        panel = document.createElement("div");
        panel.id = "cnm-task-panel";
        panel.className = "cnm-task-panel";
        const modal = document.querySelector(".cnm-modal");
        if (modal) modal.appendChild(panel);
    }

    panel.innerHTML = `
        <div class="cnm-task-title">${escapeHtml(title)}</div>
        <div class="cnm-task-progress" id="cnm-task-progress">queued…</div>
        <div class="cnm-task-progress-bar" id="cnm-task-progress-bar" style="display:none;">
            <div class="cnm-task-progress-fill" id="cnm-task-progress-fill"></div>
        </div>
        <div class="cnm-task-log" id="cnm-task-log"></div>
        <div class="cnm-task-actions">
            <button class="cnm-btn cnm-btn-small" id="cnm-task-close">Hide</button>
            <button class="cnm-btn cnm-btn-small cnm-btn-warning" id="cnm-task-restart" style="display:none">
                🔄 Restart ComfyUI
            </button>
        </div>
    `;
    panel.style.display = "flex";

    document.getElementById("cnm-task-close").onclick = () => {
        panel.style.display = "none";
    };

    let polling = true;
    const progressEl = document.getElementById("cnm-task-progress");
    const logEl = document.getElementById("cnm-task-log");

    async function poll() {
        if (!polling) return;
        try {
            const res = await _authedFetch(`/custom_node_manager/task/${taskId}`, { cache: "no-store" });
            
            if (!res.ok) {
                if (res.status === 404) {
                    handleDone();
                    return;
                }
                throw new Error(`HTTP ${res.status}`);
            }

            const t = await res.json();
            if (t.progress) progressEl.textContent = t.progress;
            
            if (t.log && t.log.length) {
                logEl.innerHTML = t.log.slice(-8).map((l) => `<div>${escapeHtml(l)}</div>`).join("");
                logEl.scrollTop = logEl.scrollHeight;
            }

            if (t.status === "done" || t.status === "completed" || t.status === "success") {
                handleDone(t);
                return;
            }

            if (t.status === "error") {
                polling = false;
                progressEl.textContent = `❌ Ошибка: ${t.error || "unknown"}`;
                progressEl.classList.add("cnm-task-err");
                progressEl.classList.remove("cnm-task-ok");
                return;
            }
        } catch (e) {
            console.warn("🦊 Task polling error:", e);
        }
        setTimeout(poll, 1500);
    }

    async function handleDone(t = {}) {
        polling = false;
        progressEl.textContent = "✅ Готово";
        progressEl.classList.add("cnm-task-ok");
        progressEl.classList.remove("cnm-task-err");

        try { await loadUpdates(); } catch (e) {
            console.warn("🦊 loadUpdates after task failed:", e);
        }

        if (typeof onSuccess === "function") {
            try { onSuccess(t); } catch (e) {
                console.error("🦊 onSuccess callback error:", e);
            }
        }

        const restartBtn = document.getElementById("cnm-task-restart");
        restartBtn.style.display = "inline-block";
        restartBtn.onclick = async () => {
            restartBtn.disabled = true;
            restartBtn.textContent = "Restarting…";
            _serverRestarting = true;

            progressEl.textContent = _t("restarting_msg");
            progressEl.classList.remove("cnm-task-ok", "cnm-task-err");

            const pbar = document.getElementById("cnm-task-progress-bar");
            const pfill = document.getElementById("cnm-task-progress-fill");
            if (pbar) pbar.style.display = "block";
            if (pfill) pfill.style.width = "5%";

            try {
                await _authedFetch("/custom_node_manager/restart", { method: "POST" });
            } catch (e) { 
                console.warn("🦊 Restart request sent (server might be down):", e);
            }
            if (pfill) pfill.style.width = "10%";

            setTimeout(() => pollPing(restartBtn), 5000);
        };

        const refreshBtn = document.querySelector(".cnm-toolbar .cnm-btn:not(.cnm-btn-primary)");
        if (refreshBtn) loadNodes(refreshBtn, { preferCache: false });
    }

    poll();
}

function pollPing(restartBtn) {
    let attempts = 0;
    const maxAttempts = 30;
    const pfill = document.getElementById("cnm-task-progress-fill");

    const interval = setInterval(async () => {
        attempts++;

        if (pfill) {
            const pct = 10 + Math.min(85, Math.sqrt(attempts / maxAttempts) * 100);
            pfill.style.width = pct.toFixed(1) + "%";
        }

        try {
            const res = await fetch("/custom_node_manager/ping", { cache: "no-store" });
            if (res.ok) {
                clearInterval(interval);
                if (pfill) pfill.style.width = "100%";
                setTimeout(() => window.location.reload(), 300);
                return;
            }
        } catch (e) { }

        if (attempts >= maxAttempts) {
            clearInterval(interval);
            _serverRestarting = false;
            restartBtn.disabled = false;
            restartBtn.textContent = "🔄 Restart ComfyUI";

            const pbar = document.getElementById("cnm-task-progress-bar");
            if (pbar) pbar.style.display = "none";

            const progressEl = document.getElementById("cnm-task-progress");
            if (progressEl) {
                progressEl.textContent = "❌ " + _t("task_failed_title");
                progressEl.classList.add("cnm-task-err");
            }
        }
    }, 2000);
}

function cnmPrompt(opts) {
    return new Promise((resolve) => {
        const { title, message, fields = [], okText = "OK", cancelText = "Cancel", danger = false } = opts || {};

        const { overlay, body, footer } = _buildDialogShell({
            title, danger,
            onClose: () => close(null),
        });

        if (message) {
            const msg = document.createElement("div");
            msg.className = "cnm-pop-message";
            msg.textContent = message;
            body.appendChild(msg);
        }

        const inputs = {};
        for (const f of fields) {
            const wrap = document.createElement("div");
            wrap.className = "cnm-pop-field";

            const label = document.createElement("label");
            label.className = "cnm-pop-label";
            label.textContent = f.label || f.id;
            if (f.required) {
                const req = document.createElement("span");
                req.className = "cnm-pop-required";
                req.textContent = " *";
                label.appendChild(req);
            }
            wrap.appendChild(label);

            const input = document.createElement("input");
            input.type = f.type || "text";
            input.className = "cnm-pop-input";
            input.placeholder = f.placeholder || "";
            input.autocomplete = "off";
            input.spellcheck = false;
            if (f.value !== undefined) input.value = f.value;
            if (f.autofocus) input.dataset.autofocus = "1";
            wrap.appendChild(input);

            body.appendChild(wrap);
            inputs[f.id] = input;
        }

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "cnm-btn";
        cancelBtn.textContent = cancelText;

        const okBtn = document.createElement("button");
        okBtn.className = danger ? "cnm-btn cnm-btn-danger" : "cnm-btn cnm-btn-primary";
        okBtn.textContent = okText;

        footer.appendChild(cancelBtn);
        footer.appendChild(okBtn);

        const close = (result) => {
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
            resolve(result);
        };

        const trySubmit = () => {
            const values = {};
            for (const f of fields) {
                const v = (inputs[f.id].value || "").trim();
                if (f.required && !v) {
                    inputs[f.id].classList.add("cnm-pop-input-invalid");
                    inputs[f.id].focus();
                    return;
                }
                values[f.id] = v;
            }
            close(values);
        };

        const onKey = (e) => {
            if (e.key === "Escape") {
                e.preventDefault(); e.stopPropagation();
                close(null);
            } else if (e.key === "Enter") {
                if (!e.shiftKey) {
                    e.preventDefault(); e.stopPropagation();
                    trySubmit();
                }
            }
        };

        cancelBtn.onclick = () => close(null);
        okBtn.onclick = trySubmit;
        document.addEventListener("keydown", onKey, true);

        const first = fields.find((f) => f.autofocus) || fields[0];
        if (first) {
            requestAnimationFrame(() => inputs[first.id].focus());
        } else {
            requestAnimationFrame(() => okBtn.focus());
        }
    });
}

function cnmConfirm(opts) {
    return new Promise((resolve) => {
        const { title, message, okText = "OK", cancelText = "Cancel", danger = false } = opts || {};

        const { overlay, body, footer } = _buildDialogShell({
            title, danger,
            onClose: () => close(false),
        });

        const msg = document.createElement("div");
        msg.className = "cnm-pop-message";
        msg.textContent = message || "";
        body.appendChild(msg);

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "cnm-btn";
        cancelBtn.textContent = cancelText;

        const okBtn = document.createElement("button");
        okBtn.className = danger ? "cnm-btn cnm-btn-danger" : "cnm-btn cnm-btn-primary";
        okBtn.textContent = okText;

        footer.appendChild(cancelBtn);
        footer.appendChild(okBtn);

        const close = (result) => {
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
            resolve(result);
        };

        const onKey = (e) => {
            if (e.key === "Escape") {
                e.preventDefault(); e.stopPropagation();
                close(false);
            } else if (e.key === "Enter") {
                e.preventDefault(); e.stopPropagation();
                close(true);
            }
        };

        cancelBtn.onclick = () => close(false);
        okBtn.onclick = () => close(true);
        document.addEventListener("keydown", onKey, true);

        requestAnimationFrame(() => okBtn.focus());
    });
}

function cnmAlert(opts) {
    return new Promise((resolve) => {
        const { title, message, okText = "OK", danger = false } = opts || {};

        const { overlay, body, footer } = _buildDialogShell({
            title, danger,
            onClose: () => close(),
        });

        const msg = document.createElement("div");
        msg.className = "cnm-pop-message";
        msg.textContent = message || "";
        body.appendChild(msg);

        const okBtn = document.createElement("button");
        okBtn.className = danger ? "cnm-btn cnm-btn-danger" : "cnm-btn cnm-btn-primary";
        okBtn.textContent = okText;
        footer.appendChild(okBtn);

        const close = () => {
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
            resolve();
        };

        const onKey = (e) => {
            if (e.key === "Escape" || e.key === "Enter") {
                e.preventDefault(); e.stopPropagation();
                close();
            }
        };

        okBtn.onclick = close;
        document.addEventListener("keydown", onKey, true);

        requestAnimationFrame(() => okBtn.focus());
    });
}

function cnmVersionPicker({ title, branch, currentTag, tags, source }) {
    return new Promise((resolve) => {
        const { overlay, body, footer } = _buildDialogShell({
            title,
            onClose: () => close(null),
        });

        const hint = document.createElement("div");
        hint.className = "cnm-pop-message";
        hint.textContent = _t("version_picker_hint");
        body.appendChild(hint);

        const srcLabel = document.createElement("div");
        srcLabel.className = "cnm-ver-source";
        if (source === "github") {
            srcLabel.textContent = "· " + _t("version_source_github");
            srcLabel.classList.add("cnm-ver-source-github");
        } else {
            srcLabel.textContent = "· " + _t("version_source_local");
        }
        body.appendChild(srcLabel);

        const listWrap = document.createElement("div");
        listWrap.className = "cnm-ver-list";

        const latestRow = _makeVersionRow({
            star: "⭐",
            ref: _t("latest_version"),
            refIsCode: false,
            date: "",
            current: false,
            disabled: false,
            tooltip: _t("latest_version_tip"),
            onClick: () => close({ kind: "pull" }),
        });
        listWrap.appendChild(latestRow);

        if (tags && tags.length) {
            for (const t of tags) {
                const isCurrent = !!(currentTag && t.ref === currentTag);
                const meta = t.date || t.commit || "";
                const row = _makeVersionRow({
                    star: "",
                    ref: t.ref,
                    refIsCode: true,
                    date: meta,
                    current: isCurrent,
                    disabled: isCurrent,
                    onClick: isCurrent ? null : () => close({ kind: "checkout", ref: t.ref }),
                });
                listWrap.appendChild(row);
            }
        }

        body.appendChild(listWrap);

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "cnm-btn";
        cancelBtn.textContent = "Cancel";
        footer.appendChild(cancelBtn);

        const close = (result) => {
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
            resolve(result);
        };

        const onKey = (e) => {
            if (e.key === "Escape") {
                e.preventDefault(); e.stopPropagation();
                close(null);
            }
        };

        cancelBtn.onclick = () => close(null);
        document.addEventListener("keydown", onKey, true);

        requestAnimationFrame(() => cancelBtn.focus());
    });
}

function _makeVersionRow({ star, ref, refIsCode, date, current, disabled, tooltip, onClick }) {
    const row = document.createElement("div");
    row.className = "cnm-ver-row";
    if (disabled) row.classList.add("cnm-ver-row-disabled");
    if (current) row.classList.add("cnm-ver-row-current");
    if (tooltip) row.title = tooltip;

    const starEl = document.createElement("span");
    starEl.className = "cnm-ver-star";
    starEl.textContent = star || "";
    row.appendChild(starEl);

    const refEl = document.createElement("span");
    refEl.className = "cnm-ver-ref" + (refIsCode ? " cnm-ver-ref-code" : "");
    refEl.textContent = ref;
    row.appendChild(refEl);

    if (date) {
        const arrow = document.createElement("span");
        arrow.className = "cnm-ver-arrow";
        arrow.textContent = "→";
        row.appendChild(arrow);

        const dateEl = document.createElement("span");
        dateEl.className = "cnm-ver-date";
        dateEl.textContent = date;
        row.appendChild(dateEl);
    }

    if (current) {
        const mark = document.createElement("span");
        mark.className = "cnm-ver-current-mark";
        mark.textContent = "✓ current";
        row.appendChild(mark);
    }

    if (onClick && !disabled) {
        row.addEventListener("click", onClick);
    }

    return row;
}

function _buildDialogShell({ title, danger, onClose }) {
    const overlay = document.createElement("div");
    overlay.className = "cnm-pop-overlay";

    const pop = document.createElement("div");
    pop.className = "cnm-pop";
    if (danger) pop.classList.add("cnm-pop-danger");

    const header = document.createElement("div");
    header.className = "cnm-pop-header";

    const titleEl = document.createElement("div");
    titleEl.className = "cnm-pop-title";
    titleEl.textContent = title || "";
    header.appendChild(titleEl);

    const headerClose = document.createElement("button");
    headerClose.type = "button";
    headerClose.className = "cnm-pop-header-close";
    headerClose.textContent = "✕";
    headerClose.title = "Close";
    headerClose.setAttribute("aria-label", "Close");
    header.appendChild(headerClose);

    const body = document.createElement("div");
    body.className = "cnm-pop-body";

    const footer = document.createElement("div");
    footer.className = "cnm-pop-footer";

    pop.appendChild(header);
    pop.appendChild(body);
    pop.appendChild(footer);
    overlay.appendChild(pop);
    document.body.appendChild(overlay);

    const doClose = () => {
        if (typeof onClose === "function") {
            try { onClose(); } catch (err) {
                console.error("🦊 popup onClose error:", err);
                try { overlay.remove(); } catch (e) { }
            }
        } else {
            try { overlay.remove(); } catch (e) { }
        }
    };

    headerClose.onclick = doClose;
    overlay.__cnmClose = doClose;

    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) doClose();
    });
    pop.addEventListener("click", (e) => e.stopPropagation());

    return { overlay, pop, body, footer, headerClose };
}

(function _installGlobalEscape() {
    if (window.__cnmGlobalEscapeInstalled) return;
    window.__cnmGlobalEscapeInstalled = true;

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const popups = document.querySelectorAll(".cnm-pop-overlay");
        if (!popups.length) return;

        e.preventDefault();
        e.stopPropagation();

        const top = popups[popups.length - 1];
        const closeFn = top.__cnmClose;
        if (typeof closeFn === "function") {
            try { closeFn(); } catch (err) {
                console.error("🦊 popup close error:", err);
                try { top.remove(); } catch (e) { }
            }
        } else {
            try { top.remove(); } catch (e) { }
        }
    }, true);
})();

const STATUS_TITLE = {
    M: "Modified",
    A: "Added",
    D: "Deleted",
    R: "Renamed",
    C: "Copied",
    U: "Unmerged",
    "?": "Unknown",
};

function _statusClass(s) {
    if (s === "M") return "m";
    if (s === "A") return "a";
    if (s === "D") return "d";
    if (s === "R" || s === "C") return "r";
    return "x";
}

function makeFileRow(f) {
    const line = document.createElement("div");
    line.className = "cnm-stash-file";

    const status = String(f.status || "?").toUpperCase();
    const statusEl = document.createElement("span");
    statusEl.className = `cnm-stash-status cnm-stash-status-${_statusClass(status)}`;
    statusEl.textContent = status;
    statusEl.title = STATUS_TITLE[status] || status;
    line.appendChild(statusEl);

    const pathEl = document.createElement("span");
    pathEl.className = "cnm-stash-path";
    pathEl.textContent = f.path || "";
    pathEl.title = f.path || "";
    line.appendChild(pathEl);

    return line;
}

function injectStyles() {
    if (document.getElementById("cnm-styles")) return;
    const style = document.createElement("style");
    style.id = "cnm-styles";
    style.textContent = `
        .cnm-topbar-block {
            display: inline-flex;
            align-items: stretch;
            align-self: center;
            flex: 0 0 auto;
            height: 32px;
            margin: 0 0 0 5px;
            background: #2b2a32;
            border-radius: 6px;
            overflow: hidden;
            box-sizing: border-box;
        }
        .cnm-topbar-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            padding: 0 10px;
            margin: 0;
            background: transparent;
            border: none;
            color: var(--fg-color);
            cursor: pointer;
            transition: background 0.15s;
            height: 100%;
            font-family: inherit;
            font-size: 13px;
            box-sizing: border-box;
        }
        .cnm-topbar-btn:hover:not(:disabled) {
            background: #52525e;
        }
        .cnm-topbar-btn:active:not(:disabled) {
            background: #52525e;
            filter: brightness(0.92);
        }
        .cnm-topbar-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .cnm-topbar-icon {
            font-size: 16px;
            line-height: 1;
        }
        .cnm-topbar-num {
            font-size: 16px;
            font-weight: 800;
            font-family: monospace;
            color: #10b981;
            margin-left: 1px;
            line-height: 1;
        }
        .cnm-topbar-updates-active {
            background: #2b2a32;
        }
        .cnm-topbar-updates-active:hover:not(:disabled) {
            background: #52525e;
        }

        .cnm-overlay {
            position: fixed; inset: 0; background: rgba(0,0,0,0.65);
            display: flex; align-items: center; justify-content: center;
            z-index: 2147483647;
        }
        .cnm-modal {
            background: var(--comfy-menu-bg);
            border: 1px solid var(--border-color);
            border-radius: 10px;
            width: min(900px, 92vw);
            height: min(80vh, 900px);
            display: flex; flex-direction: column;
            box-shadow: 0 8px 24px rgba(0,0,0,0.4);
            overflow: hidden;
        }
        .cnm-header {
            display: flex; align-items: center; justify-content: space-between;
            padding: 14px 18px;
            border-bottom: 1px solid var(--border-color);
        }
        .cnm-title { font-size: 16px; font-weight: 600; color: var(--fg-color); }
        .cnm-toolbar {
            display: flex; align-items: center; gap: 10px;
            padding: 10px 18px;
            border-bottom: 1px solid var(--border-color);
        }
        .cnm-toolbar .cnm-search-wrap {
            position: relative !important;
            flex: 1 1 auto;
            display: flex;
            align-items: center;
            min-width: 120px;
        }
        .cnm-toolbar .cnm-search-wrap .cnm-search {
            width: 100%;
            padding: 6px 30px 6px 12px;
            font-size: 13px;
            background: var(--comfy-input-bg);
            color: var(--fg-color);
            border: 1px solid var(--border-color);
            border-radius: 4px;
            box-sizing: border-box;
        }
        .cnm-toolbar .cnm-search-wrap .cnm-search:focus {
            outline: none;
            border-color: #3b82f6;
            box-shadow: 0 0 0 2px rgba(59,130,246,0.25);
        }
        .cnm-toolbar .cnm-search-wrap .cnm-search-clear {
            position: absolute !important;
            right: 6px;
            top: 50%;
            transform: translateY(-50%);
            width: 20px;
            height: 20px;
            padding: 0;
            margin: 0;
            background: transparent;
            border: none;
            color: var(--descrip-text);
            font-size: 12px;
            line-height: 1;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 3px;
            transition: background 0.15s, color 0.15s;
            z-index: 2;
        }
        .cnm-toolbar .cnm-search-wrap .cnm-search-clear:hover {
            background: var(--comfy-menu-secondary-bg);
            color: var(--fg-color);
        }
        .cnm-status {
            font-size: 12px;
            color: var(--descrip-text);
            white-space: pre-line;
            text-align: right;
            line-height: 1.3;
        }
        .cnm-list {
            flex: 1; overflow-y: auto;
            padding: 10px 18px 18px;
            display: flex; flex-direction: column; gap: 8px;
        }
        .cnm-empty {
            text-align: center; color: var(--descrip-text);
            padding: 40px 0; font-size: 13px;
        }
        .cnm-error { color: #ef4444; }
        .cnm-empty-info {
            color: #10b981;
            font-size: 14px;
            font-weight: 500;
            animation: cnmPulse 1.6s ease-in-out infinite;
        }
        @keyframes cnmPulse {
            0%, 100% { opacity: 0.7; }
            50%      { opacity: 1;   }
        }

        .cnm-row {
            background: var(--comfy-input-bg);
            border: 1px solid var(--border-color);
            border-radius: 6px;
            padding: 10px 12px;
            display: flex; flex-direction: column; gap: 6px;
        }
        .cnm-row-warn { border-color: #f59e0b; }
        .cnm-row-has-update {
            border-left: 3px solid #10b981;
            padding-left: 9px;
        }
        .cnm-row-head {
            display: flex; align-items: center; gap: 10px;
        }
        .cnm-row-head .cnm-badges {
            margin-left: auto;
        }
        .cnm-row-check {
            flex: 0 0 auto;
            width: 16px;
            height: 16px;
            cursor: pointer;
            accent-color: #3b82f6;
            margin: 0;
        }
        .cnm-row-title {
            font-size: 14px; font-weight: 600; color: var(--fg-color);
            word-break: break-all;
        }
        .cnm-badges { display: flex; gap: 6px; flex-wrap: wrap; }
        .cnm-badge {
            font-size: 11px; padding: 2px 7px; border-radius: 10px;
            background: var(--bg-color); color: var(--fg-color);
            border: 1px solid var(--border-color);
        }
        .cnm-badge-tag { background: #3b82f6; color: white; border-color: #3b82f6; }
        .cnm-badge-branch { background: #6366f1; color: white; border-color: #6366f1; }
        .cnm-badge-commit { font-family: monospace; }
        .cnm-badge-warn { background: #f59e0b; color: white; border-color: #f59e0b; }
        .cnm-badge-error { background: #dc2626; color: white; border-color: #dc2626; }
        .cnm-badge-update {
            background: #10b981;
            color: white;
            border-color: #10b981;
            font-weight: 600;
        }
        .cnm-badge-version {
            background: rgba(59,130,246,0.18);
            color: var(--fg-color);
            border: 1px solid rgba(59,130,246,0.4);
            font-weight: 600;
        }
        .cnm-badge-version-text {
            font-family: monospace;
        }
        .cnm-badge-source {
            font-size: 10px;
            font-weight: 400;
            color: var(--descrip-text);
            opacity: 0.85;
        }

        .cnm-row-meta { font-size: 12px; }
        .cnm-link { color: var(--primary-color, #4a9eff); text-decoration: none; }
        .cnm-link:hover { text-decoration: underline; }
        .cnm-muted { color: var(--descrip-text); font-style: italic; }
        .cnm-row-desc { font-size: 12px; color: var(--descrip-text); }

        .cnm-actions { display: flex; gap: 6px; margin-top: 4px; flex-wrap: wrap; }

        .cnm-btn {
            padding: 6px 12px; font-size: 12px;
            background: var(--comfy-menu-bg);
            border: 1px solid var(--border-color);
            border-radius: 4px; color: var(--fg-color);
            cursor: pointer; transition: background 0.15s;
        }
        .cnm-btn:hover:not(:disabled) { background: var(--comfy-menu-secondary-bg); }
        .cnm-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .cnm-btn-small { padding: 4px 10px; }
        .cnm-btn-primary { background: #3b82f6; border-color: #3b82f6; color: white; }
        .cnm-btn-primary:hover:not(:disabled) { background: #2563eb; }
        .cnm-btn-danger { background: #dc2626; border-color: #dc2626; color: white; }
        .cnm-btn-danger:hover:not(:disabled) { background: #b91c1c; }
        .cnm-btn-warning { background: #f59e0b; border-color: #f59e0b; color: white; }
        .cnm-btn-warning:hover:not(:disabled) { background: #d97706; }

        .cnm-task-panel {
            border-top: 1px solid var(--border-color);
            background: var(--comfy-menu-bg);
            padding: 10px 18px;
            display: none;
            flex-direction: column; gap: 6px;
            max-height: 240px; overflow: hidden;
        }
        .cnm-task-title { font-size: 13px; font-weight: 600; color: var(--fg-color); word-break: break-all; }
        .cnm-task-progress { font-size: 12px; color: var(--descrip-text); }
        .cnm-task-progress.cnm-task-ok { color: #10b981; }
        .cnm-task-progress.cnm-task-err { color: #ef4444; }
        .cnm-task-progress-bar {
            height: 6px;
            background: rgba(16,185,129,0.15);
            border-radius: 3px;
            overflow: hidden;
            margin-top: 4px;
        }
        .cnm-task-progress-fill {
            height: 100%;
            background: #10b981;
            width: 0%;
            transition: width 0.4s ease-out;
            border-radius: 3px;
        }
        .cnm-restart-progress-bar {
            height: 4px;
            background: rgba(16,185,129,0.15);
            border-radius: 2px;
            overflow: hidden;
            margin: 12px auto 0;
            max-width: 260px;
        }
        .cnm-restart-progress-fill {
            height: 100%;
            width: 35%;
            background: #10b981;
            border-radius: 2px;
            animation: cnmRestartSlide 1.4s ease-in-out infinite;
        }
        @keyframes cnmRestartSlide {
            0%   { transform: translateX(-100%); }
            100% { transform: translateX(385%); }
        }
        .cnm-task-log {
            font-family: monospace; font-size: 11px;
            color: var(--descrip-text);
            max-height: 110px; overflow-y: auto;
            background: var(--bg-color); border: 1px solid var(--border-color);
            border-radius: 4px; padding: 6px 8px;
        }
        .cnm-task-log:empty { display: none; }
        .cnm-task-actions { display: flex; gap: 6px; }

        .cnm-pop-overlay {
            position: fixed; inset: 0;
            background: rgba(0,0,0,0.7);
            display: flex; align-items: center; justify-content: center;
            z-index: 13000;
            animation: cnmPopFadeIn 0.12s ease-out;
        }
        @keyframes cnmPopFadeIn { from { opacity: 0; } to { opacity: 1; } }
        .cnm-pop {
            background: var(--comfy-menu-bg);
            border: 1px solid var(--border-color);
            border-radius: 8px;
            width: min(520px, 92vw);
            max-height: 85vh;
            display: flex; flex-direction: column;
            box-shadow: 0 12px 32px rgba(0,0,0,0.5);
            animation: cnmPopScaleIn 0.14s ease-out;
        }
        @keyframes cnmPopScaleIn {
            from { transform: scale(0.96); opacity: 0; }
            to   { transform: scale(1);    opacity: 1; }
        }
        .cnm-pop-danger { border-color: #7f1d1d; }
        .cnm-pop .cnm-pop-header {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 10px !important;
            padding: 12px 16px !important;
            border-bottom: 1px solid var(--border-color);
        }
        .cnm-pop .cnm-pop-header .cnm-pop-title {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            margin: 0 !important;
            font-size: 15px;
            font-weight: 600;
            color: var(--fg-color);
            word-break: break-word;
        }
        .cnm-pop .cnm-pop-header .cnm-pop-header-close {
            flex: 0 0 auto !important;
            width: 26px !important;
            height: 26px !important;
            padding: 0 !important;
            margin: 0 !important;
            background: transparent;
            border: 1px solid var(--border-color);
            color: var(--descrip-text);
            cursor: pointer;
            border-radius: 4px;
            font-size: 13px;
            line-height: 1;
            display: inline-flex !important;
            align-items: center;
            justify-content: center;
            transition: background 0.15s, color 0.15s;
        }
        .cnm-pop .cnm-pop-header .cnm-pop-header-close:hover {
            background: var(--comfy-menu-secondary-bg);
            color: var(--fg-color);
        }
        .cnm-pop .cnm-pop-header .cnm-pop-header-close:active {
            background: rgba(220,38,38,0.15);
            color: #ef4444;
            border-color: #ef4444;
        }
        .cnm-pop-body {
            padding: 14px 16px;
            overflow-y: auto;
            display: flex; flex-direction: column; gap: 12px;
        }
        .cnm-pop-message {
            font-size: 13px; line-height: 1.45;
            color: var(--descrip-text);
            white-space: pre-wrap;
        }
        .cnm-pop-field { display: flex; flex-direction: column; gap: 4px; }
        .cnm-pop-label {
            font-size: 12px; color: var(--fg-color);
            font-weight: 500;
        }
        .cnm-pop-required { color: #ef4444; }
        .cnm-pop-input {
            padding: 8px 10px;
            font-size: 13px;
            background: var(--bg-color);
            color: var(--fg-color);
            border: 1px solid var(--border-color);
            border-radius: 4px;
            box-sizing: border-box;
            font-family: inherit;
        }
        .cnm-pop-input:focus {
            outline: none;
            border-color: #3b82f6;
            box-shadow: 0 0 0 2px rgba(59,130,246,0.25);
        }
        .cnm-pop-input-invalid {
            border-color: #ef4444;
            box-shadow: 0 0 0 2px rgba(239,68,68,0.25);
        }
        .cnm-pop-footer {
            padding: 12px 16px;
            border-top: 1px solid var(--border-color);
            display: flex; justify-content: flex-end; gap: 8px;
        }

        .cnm-ver-list {
            display: flex; flex-direction: column;
            border: 1px solid var(--border-color);
            border-radius: 6px;
            overflow: hidden;
            background: var(--bg-color);
        }
        .cnm-ver-row {
            display: flex; align-items: center; gap: 8px;
            padding: 10px 12px;
            cursor: pointer;
            transition: background 0.1s;
            user-select: none;
        }
        .cnm-ver-row + .cnm-ver-row {
            border-top: 1px solid var(--border-color);
        }
        .cnm-ver-row:hover:not(.cnm-ver-row-disabled) {
            background: var(--comfy-menu-secondary-bg);
        }
        .cnm-ver-row-disabled {
            cursor: default;
        }
        .cnm-ver-row-current {
            background: rgba(59,130,246,0.08);
        }
        .cnm-ver-row-current:hover {
            background: rgba(59,130,246,0.08);
        }
        .cnm-ver-star {
            flex: 0 0 20px;
            font-size: 14px;
            text-align: center;
        }
        .cnm-ver-ref {
            flex: 1 1 auto;
            font-size: 13px;
            font-weight: 600;
            color: var(--fg-color);
            word-break: break-all;
        }
        .cnm-ver-ref-code {
            font-family: monospace;
            font-weight: 500;
        }
        .cnm-ver-arrow {
            flex: 0 0 auto;
            font-size: 12px;
            color: var(--descrip-text);
            opacity: 0.7;
        }
        .cnm-ver-date {
            flex: 0 0 auto;
            font-size: 12px;
            font-family: monospace;
            color: var(--descrip-text);
        }
        .cnm-ver-current-mark {
            flex: 0 0 auto;
            font-size: 11px;
            color: #10b981;
            font-weight: 600;
            margin-left: 6px;
        }
        .cnm-ver-row-disabled .cnm-ver-ref {
            color: var(--descrip-text);
        }
        .cnm-ver-source {
            font-size: 11px;
            color: var(--descrip-text);
            font-style: italic;
            margin-top: -6px;
            margin-bottom: 4px;
        }
        .cnm-ver-source-github {
            color: #10b981;
            font-style: normal;
            font-weight: 500;
        }

        /* ---------- Update preview ---------- */
        .cnm-preview-warning {
            font-size: 12px;
            color: #f59e0b;
            padding: 8px 10px;
            background: rgba(245,158,11,0.08);
            border-left: 3px solid #f59e0b;
            border-radius: 4px;
        }
        .cnm-preview-section-title {
            font-size: 12px;
            font-weight: 600;
            color: var(--fg-color);
            margin-top: 4px;
        }
        .cnm-preview-commits {
            display: flex;
            flex-direction: column;
            gap: 3px;
            max-height: 220px;
            overflow-y: auto;
            padding: 8px 10px;
            background: var(--bg-color);
            border: 1px solid var(--border-color);
            border-radius: 4px;
        }
        .cnm-preview-commit {
            font-size: 12px;
            display: flex;
            align-items: baseline;
            gap: 0;
            line-height: 1.4;
        }
        .cnm-preview-sha {
            font-family: monospace;
            color: #3b82f6;
            font-weight: 600;
            flex: 0 0 auto;
        }
        .cnm-preview-sep {
            color: var(--descrip-text);
            opacity: 0.6;
        }
        .cnm-preview-subject {
            color: var(--fg-color);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            min-width: 0;
        }
        .cnm-preview-more {
            font-size: 11px;
            color: var(--descrip-text);
            font-style: italic;
            margin-top: 4px;
        }
        .cnm-preview-stats {
            font-size: 12px;
            color: var(--descrip-text);
            font-family: monospace;
        }
        .cnm-preview-files {
            display: flex;
            flex-direction: column;
            gap: 2px;
            padding: 6px 10px;
            background: var(--bg-color);
            border: 1px solid var(--border-color);
            border-radius: 4px;
            max-height: 140px;
            overflow-y: auto;
        }
        .cnm-preview-file {
            font-size: 12px;
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 8px;
            line-height: 1.4;
        }
        .cnm-preview-path {
            font-family: monospace;
            color: var(--fg-color);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            min-width: 0;
        }
        .cnm-preview-nums {
            font-family: monospace;
            flex: 0 0 auto;
        }

        .cnm-updates-chip {
            padding: 6px 12px;
            font-size: 12px;
            font-weight: 600;
            background: #10b981;
            color: white;
            border: 1px solid #10b981;
            border-radius: 4px;
            cursor: pointer;
            transition: background 0.15s, box-shadow 0.15s;
            white-space: nowrap;
        }
        .cnm-updates-chip:hover {
            background: #059669;
        }
        .cnm-updates-chip-active {
            background: #047857;
            box-shadow: 0 0 0 2px rgba(16,185,129,0.35);
        }
        .cnm-updates-chip-checking {
            background: #6b7280;
            border-color: #6b7280;
            cursor: default;
        }
        .cnm-updates-chip-checking:hover {
            background: #6b7280;
        }

        .cnm-badge-clickable {
            cursor: pointer;
            transition: filter 0.15s, transform 0.1s;
        }
        .cnm-badge-clickable:hover {
            filter: brightness(1.15);
            transform: translateY(-1px);
        }
        .cnm-badge-clickable:active {
            transform: translateY(0);
        }

        .cnm-stash-row {
            display: flex; align-items: flex-start; gap: 12px;
            padding: 12px;
        }
        .cnm-stash-row + .cnm-stash-row {
            border-top: 1px solid var(--border-color);
        }
        .cnm-stash-info {
            flex: 1 1 auto;
            display: flex; flex-direction: column; gap: 3px;
            min-width: 0;
        }
        .cnm-stash-head {
            display: flex; align-items: baseline; gap: 0;
            font-size: 12px;
        }
        .cnm-stash-ref {
            font-family: monospace;
            color: #f59e0b;
            font-weight: 600;
        }
        .cnm-stash-sep {
            color: var(--descrip-text);
            opacity: 0.6;
        }
        .cnm-stash-date {
            font-family: monospace;
            font-size: 12px;
            color: var(--descrip-text);
        }
        .cnm-stash-base {
            font-size: 12px;
            color: var(--descrip-text);
            display: flex; align-items: baseline; gap: 0;
            min-width: 0;
        }
        .cnm-stash-base-label {
            color: var(--descrip-text);
            font-weight: 500;
        }
        .cnm-stash-base-subject {
            color: var(--descrip-text);
            font-style: italic;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 340px;
        }
        .cnm-stash-stats {
            font-size: 12px;
            color: var(--descrip-text);
            margin-top: 2px;
        }
        .cnm-stash-ins {
            color: #10b981;
            font-family: monospace;
            font-weight: 600;
        }
        .cnm-stash-del {
            color: #ef4444;
            font-family: monospace;
            font-weight: 600;
        }
        .cnm-stash-files {
            margin-top: 6px;
            display: flex;
            flex-direction: column;
            gap: 2px;
            max-height: 220px;
            overflow-y: auto;
            padding-right: 4px;
        }
        .cnm-stash-files::-webkit-scrollbar {
            width: 6px;
        }
        .cnm-stash-files::-webkit-scrollbar-thumb {
            background: var(--border-color);
            border-radius: 3px;
        }
        .cnm-stash-files::-webkit-scrollbar-thumb:hover {
            background: var(--descrip-text);
        }
        .cnm-stash-file {
            display: flex;
            gap: 8px;
            align-items: baseline;
            font-size: 12px;
            line-height: 1.4;
        }
        .cnm-stash-status {
            flex: 0 0 auto;
            font-family: monospace;
            font-weight: 700;
            width: 14px;
            text-align: center;
        }
        .cnm-stash-status-m { color: #f59e0b; }
        .cnm-stash-status-a { color: #10b981; }
        .cnm-stash-status-d { color: #ef4444; }
        .cnm-stash-status-r { color: #3b82f6; }
        .cnm-stash-status-x { color: var(--descrip-text); }
        .cnm-stash-path {
            font-family: monospace;
            color: var(--fg-color);
            word-break: break-all;
            min-width: 0;
        }
        .cnm-stash-toggle {
            align-self: flex-start;
            margin-top: 6px;
            padding: 3px 10px;
            background: transparent;
            border: 1px dashed var(--border-color);
            border-radius: 4px;
            color: var(--descrip-text);
            cursor: pointer;
            font-size: 11px;
            transition: background 0.15s, color 0.15s;
        }
        .cnm-stash-toggle:hover {
            background: var(--comfy-menu-secondary-bg);
            color: var(--fg-color);
        }
        .cnm-stash-actions {
            flex: 0 0 auto;
            display: flex;
            flex-direction: column;
            gap: 6px;
            align-self: flex-start;
        }

        .cnm-select-bar {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 18px;
            background: rgba(16,185,129,0.08);
            border-bottom: 1px solid var(--border-color);
        }
        .cnm-select-counter {
            font-size: 12px;
            color: var(--descrip-text);
        }

        .cnm-toast-container {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            z-index: 14000;
            pointer-events: none;
        }
        .cnm-toast {
            background: var(--comfy-menu-bg);
            border-radius: 6px;
            padding: 12px 20px;
            font-size: 14px;
            color: var(--fg-color);
            box-shadow: 0 6px 24px rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 260px;
            max-width: 420px;
            pointer-events: auto;
            animation: cnmToastIn 0.2s ease-out;
            white-space: pre-line;
        }
        .cnm-toast.cnm-toast-out {
            animation: cnmToastOut 0.25s ease-in forwards;
        }
        @keyframes cnmToastIn {
            from { transform: scale(0.92); opacity: 0; }
            to   { transform: scale(1);    opacity: 1; }
        }
        @keyframes cnmToastOut {
            from { transform: scale(1);    opacity: 1; }
            to   { transform: scale(0.92); opacity: 0; }
        }
        .cnm-toast-icon {
            flex: 0 0 auto;
            font-size: 15px;
            line-height: 1;
        }
        .cnm-toast-text {
            flex: 1 1 auto;
            word-break: break-word;
        }
        .cnm-toast-success {
            border: 1px solid #10b981;
            box-shadow: 0 6px 24px rgba(16,185,129,0.25), 0 6px 24px rgba(0,0,0,0.5);
        }
        .cnm-toast-error {
            border: 1px solid #dc2626;
            box-shadow: 0 6px 24px rgba(220,38,38,0.25), 0 6px 24px rgba(0,0,0,0.5);
        }
        .cnm-toast-info {
            border: 1px solid #3b82f6;
            box-shadow: 0 6px 24px rgba(59,130,246,0.25), 0 6px 24px rgba(0,0,0,0.5);
        }

        .cnm-detected-url {
            font-size: 11px;
            color: var(--descrip-text);
            text-decoration: none;
        }
        .cnm-detected-url:hover {
            text-decoration: underline;
        }
        .cnm-settings-select {
            padding: 4px 8px;
            font-size: 13px;
            background: var(--comfy-input-bg);
            color: var(--fg-color);
            border: 1px solid var(--border-color);
            border-radius: 4px;
            cursor: pointer;
            min-width: 180px;
        }
        .cnm-settings-select:focus {
            outline: none;
            border-color: #3b82f6;
        }

        .cnm-lang-btn {
            padding: 6px 10px;
            font-size: 12px;
            line-height: 1;
            flex: 0 0 auto;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-weight: 600;
            letter-spacing: 0.02em;
        }
        .cnm-lang-btn .cnm-lang-globe {
            font-size: 13px;
            line-height: 1;
        }
        .cnm-lang-btn .cnm-lang-code {
            font-size: 11px;
            font-family: monospace;
            color: var(--descrip-text);
            font-weight: 700;
        }

        .cnm-lang-list {
            display: flex; flex-direction: column;
            border: 1px solid var(--border-color);
            border-radius: 6px;
            overflow: hidden;
            background: var(--bg-color);
        }
        .cnm-lang-row {
            display: flex; align-items: center; justify-content: space-between;
            padding: 10px 14px;
            cursor: pointer;
            transition: background 0.1s;
            user-select: none;
            font-size: 13px;
            color: var(--fg-color);
        }
        .cnm-lang-row + .cnm-lang-row {
            border-top: 1px solid var(--border-color);
        }
        .cnm-lang-row:hover {
            background: var(--comfy-menu-secondary-bg);
        }
        .cnm-lang-row-current {
            background: rgba(59,130,246,0.08);
        }
        .cnm-lang-row-current:hover {
            background: rgba(59,130,246,0.08);
        }
        .cnm-lang-name {
            flex: 1 1 auto;
        }
        .cnm-lang-mark {
            color: #10b981;
            font-weight: 600;
            margin-left: 8px;
        }
    `;
    document.head.appendChild(style);
}

function _isNetworkError(e) {
    if (!e) return false;
    const msg = String(e.message || "");
    return (
        e.name === "TypeError" ||
        /network|failed to fetch|fetch resource/i.test(msg)
    );
}

function _getToastContainer() {
    let c = document.getElementById("cnm-toast-container");
    if (!c) {
        c = document.createElement("div");
        c.id = "cnm-toast-container";
        c.className = "cnm-toast-container";
        document.body.appendChild(c);
    }
    return c;
}

function cnmToast(message, type = "info", durationMs = 3000) {
    const container = _getToastContainer();

    const toast = document.createElement("div");
    toast.className = `cnm-toast cnm-toast-${type}`;

    const icon = document.createElement("span");
    icon.className = "cnm-toast-icon";
    if (type === "success") icon.textContent = "✅";
    else if (type === "error") icon.textContent = "❌";
    else icon.textContent = "ℹ️";
    toast.appendChild(icon);

    const text = document.createElement("span");
    text.className = "cnm-toast-text";
    text.textContent = message;
    toast.appendChild(text);

    container.appendChild(toast);

    const remove = () => {
        toast.classList.add("cnm-toast-out");
        setTimeout(() => {
            try { toast.remove(); } catch (e) { }
            if (container.children.length === 0) {
                try { container.remove(); } catch (e) { }
            }
        }, 250);
    };

    setTimeout(remove, durationMs);
    return { close: remove };
}

window._cnmTestToast = function () {
    cnmToast("Test success message", "success");
    setTimeout(() => cnmToast("Test error message", "error"), 400);
    setTimeout(() => cnmToast("Test info message", "info"), 800);
};

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;",
    })[c]);
}
