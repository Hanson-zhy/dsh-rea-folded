window.__ModuleLoader__.load({
	id: "dsh-rea-folded",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		const React = require("react");
		const h = React.createElement;
		let P = {};
		try {
			P = require("@deepseek-ai/dsh-client-ui-primitives") || {};
		} catch (e) {
			P = {};
		}
		const has = (name) => P[name] !== undefined && P[name] !== null;

		// ── styles: DSH tokens only, so light/dark follow the host ──
		const CSS = `
.dshr{display:flex;flex-direction:column;gap:20px;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary)}
.dshr-section{display:flex;flex-direction:column}
.dshr-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding-bottom:4px}
.dshr-title{margin:0;font-size:13px;font-weight:600}
.dshr-desc{margin:2px 0 0;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.dshr-row{display:flex;align-items:flex-start;gap:10px;padding:10px 0}
.dshr-row+.dshr-row{border-top:0.5px solid var(--dsw-alias-border-l2)}
.dshr-mark{flex:none;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;margin-top:1px;color:#fff}
.dshr-ok{background:var(--dsw-alias-state-success-primary)}
.dshr-bad{background:var(--dsw-alias-state-error-primary)}
.dshr-warn{background:var(--dsw-alias-state-warn-primary)}
.dshr-idle{background:var(--dsw-alias-label-dimmed,#999)}
.dshr-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.dshr-label{font-weight:500}
.dshr-hint{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.dshr-cmd{display:flex;align-items:center;gap:8px;margin-top:4px}
.dshr-code{flex:1;min-width:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;padding:6px 8px;border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-2);word-break:break-all}
.dshr-link{color:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));font-size:12px;text-decoration:none}
.dshr-link:hover{text-decoration:underline}
.dshr-btn{display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:var(--dsw-radius-md,8px);border:0.5px solid var(--dsw-alias-border-l4);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;flex:none}
.dshr-btn:disabled{opacity:.45;cursor:default}
.dshr-error{color:var(--dsw-alias-state-error-primary);font-size:12px}
.dshr-field{display:flex;flex-direction:column;gap:4px;margin-bottom:12px}
.dshr-input{height:32px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
`;
		const STYLE_ID = "dsh-rea-folded/plugin-page.css";
		if (typeof document !== "undefined") {
			let tag = document.querySelector("style[data-plugin-css=" + JSON.stringify(STYLE_ID) + "]");
			if (tag === null) {
				tag = document.createElement("style");
				tag.dataset.plugin = "dsh-rea-folded";
				tag.dataset.pluginCss = STYLE_ID;
				document.head.appendChild(tag);
			}
			tag.textContent = CSS;
		}

		// ── locale ─────────────────────────────────────────────────────────
		const NS = "dshRea";
		/** Host entry id whose volatile Config this page edits (cordis.patch.yml). */
		const ENTRY = "rea-folded";
		const PACKAGE = "dsh-rea-folded";
		const GHIDRA_RELEASES = "https://github.com/NationalSecurityAgency/ghidra/releases";
		const MESSAGES = {
			zh: {
				summary: "把 REA 逆向分析工具折叠成 rea_tools/rea_call 两个原生工具接入 DSH。",
				checkTitle: "环境检查", checkDesc: "逐项确认 REA 能正常工作。标灰的是可选项。", recheck: "重新检查", checking: "检查中…", checkFailed: "无法读取状态：{e}",
				reaLabel: "REA 命令行工具", reaOk: "已安装 {v}", reaMissing: "未找到 rea 命令。先全局安装 REA：", reaOld: "版本 {v} 过旧，需要 {min} 或更高。旧版会让 DeepSeek 原生模型每轮报错，请升级：", reaNoVersion: "找到 {p}，但读取不到版本号。请升级到最新版：",
				toolsLabel: "工具已加载", toolsOk: "已加载 2 个折叠工具（rea_tools / rea_call）", toolsNone: "还没有加载到 REA 工具。REA 安装或升级后，请重启 DSH。", toolsUnknown: "当前 DSH 不提供工具统计；如果对话里能调用 rea_tools / rea_call 即为正常。",
				ghidraLabel: "Ghidra（可选：原生二进制反编译）", ghidraUnset: "未配置。分析 exe / ELF / Mach-O 等原生程序需要 Ghidra {s}.x；JavaScript / Electron 和 .NET 分析不需要。下载后把安装目录填到下方设置里：", ghidraMissing: "目录不存在：{d}", ghidraBadVersion: "检测到 Ghidra {v}，REA 需要 {s}.x。", ghidraNoVersion: "{d} 不像是 Ghidra 安装目录（缺少 Ghidra/application.properties）。", ghidraOk: "Ghidra {v}（{src}）", srcSettings: "来自下方设置", srcEnv: "来自环境变量 GHIDRA_INSTALL_DIR", download: "下载 Ghidra",
				javaLabel: "Java（Ghidra 需要）", javaOk: "Java {m}", javaMissing: "未安装 Java。Ghidra 需要 JDK {min} 或更高：", javaOld: "Java {m} 过旧，Ghidra 需要 JDK {min} 或更高：", javaSkip: "只有使用 Ghidra 时才需要。",
				tryTitle: "试一试", tryDesc: "在对话里直接这样说，模型会调用 REA 工具：",
				try1: "用 REA 分析 /Applications/Visual Studio Code.app 这个 Electron 应用，列出主进程入口和 preload 脚本",
				try2: "用 REA 看看这个 .NET 程序集有哪些公开类型和入口点：<文件路径>",
				try3: "用 REA 打开 <二进制路径>，给我概览并反编译 main 函数（需要 Ghidra）",
				settingsTitle: "设置", settingsDesc: "保存后 REA 会自动重启并使用新设置。",
				ghidraDir: "Ghidra 安装目录", ghidraDirHint: "例如 /Applications/ghidra_12.1.1_PUBLIC。留空则使用环境变量 GHIDRA_INSTALL_DIR。",
				timeout: "单次工具调用超时（毫秒）", timeoutHint: "反编译大型程序可能需要几分钟，默认 300000（5 分钟）。",
				overridden: "已修改", reset: "恢复默认", invalidNumber: "请填写数字（至少 10000）。",
				readOnly: "本部署的设置为只读。", unavailable: "REA 插件当前未启用，暂时无法修改设置。", saveFailed: "保存失败，输入已保留供你修改。", save: "保存", saving: "保存中…",
				noForm: "当前 DSH 版本不支持在这里编辑设置，请在 profile 的 cordis.patch.yml 里配置 id 为 rea-folded 的条目。",
				copy: "复制", copied: "已复制"
			},
			en: {
				summary: "Brings the REA reverse-engineering tools into DSH as two folded native tools: rea_tools (browse the catalog) and rea_call (run one).",
				checkTitle: "Setup check", checkDesc: "Confirms REA can work here. Greyed items are optional.", recheck: "Check again", checking: "Checking…", checkFailed: "Could not read the status: {e}",
				reaLabel: "REA command-line tool", reaOk: "Installed {v}", reaMissing: "The rea command was not found. Install REA globally:", reaOld: "Version {v} is too old; {min} or newer is required. Older releases make DeepSeek's native model fail every turn. Upgrade:", reaNoVersion: "Found {p} but could not read its version. Upgrade to the latest release:",
				toolsLabel: "Tools loaded", toolsOk: "2 folded tools are loaded (rea_tools / rea_call)", toolsNone: "No REA tools are loaded yet. Restart DSH after installing or upgrading REA.", toolsUnknown: "This DSH does not report tool counts; if a chat can call rea_tools / rea_call, it works.",
				ghidraLabel: "Ghidra (optional: native binary decompilation)", ghidraUnset: "Not configured. Analyzing native programs (exe / ELF / Mach-O) needs Ghidra {s}.x; JavaScript / Electron and .NET analysis do not. Download it and enter the install directory in the settings below:", ghidraMissing: "Directory not found: {d}", ghidraBadVersion: "Found Ghidra {v}; REA needs {s}.x.", ghidraNoVersion: "{d} does not look like a Ghidra install (no Ghidra/application.properties).", ghidraOk: "Ghidra {v} ({src})", srcSettings: "from the settings below", srcEnv: "from GHIDRA_INSTALL_DIR", download: "Download Ghidra",
				javaLabel: "Java (needed by Ghidra)", javaOk: "Java {m}", javaMissing: "Java is not installed. Ghidra needs JDK {min} or newer:", javaOld: "Java {m} is too old; Ghidra needs JDK {min} or newer:", javaSkip: "Only needed when you use Ghidra.",
				tryTitle: "Try it", tryDesc: "Say this in a chat and the model calls the REA tools:",
				try1: "Use REA to analyze the Electron app /Applications/Visual Studio Code.app and list its main-process entry and preload scripts",
				try2: "Use REA to list the public types and entry points of this .NET assembly: <file path>",
				try3: "Use REA to open <binary path>, give me an overview, and decompile main (needs Ghidra)",
				settingsTitle: "Settings", settingsDesc: "REA restarts with the new settings when you save.",
				ghidraDir: "Ghidra install directory", ghidraDirHint: "For example /Applications/ghidra_12.1.1_PUBLIC. Leave blank to use the GHIDRA_INSTALL_DIR environment variable.",
				timeout: "Timeout per tool call (ms)", timeoutHint: "Decompiling a large program can take minutes. Default 300000 (5 minutes).",
				overridden: "Changed", reset: "Reset to default", invalidNumber: "Enter a number (at least 10000).",
				readOnly: "This deployment stores settings read-only.", unavailable: "The REA plugin is off, so its settings cannot be changed right now.", saveFailed: "Saving failed; your input was kept for you to correct.", save: "Save", saving: "Saving…",
				noForm: "This DSH version cannot edit these settings here; configure the entry with id rea in your profile's cordis.patch.yml.",
				copy: "Copy", copied: "Copied"
			}
		};
		function fmt(text, vars) {
			return String(text).replace(/\{(\w+)\}/g, (_, key) => (vars && vars[key] !== undefined ? String(vars[key]) : ""));
		}

		// ── host calls (Typert Remote `rea/*` over the Connection RPC carrier) ──
		let connectionSvc = null;
		async function api(method) {
			if (connectionSvc === null || connectionSvc === undefined) throw new Error("connection not ready");
			const envelope = await connectionSvc.rpc.call("/api", "rea/" + method, { args: { request: null } });
			if (envelope && typeof envelope === "object" && envelope.ok === false) throw new Error((envelope.error && envelope.error.message) || "request failed");
			return envelope && typeof envelope === "object" && envelope.ok === true && "value" in envelope ? envelope.value : envelope;
		}
		function copyText(text) {
			if (has("writeClipboard")) return Promise.resolve(P.writeClipboard(text));
			if (typeof navigator !== "undefined" && navigator.clipboard) return navigator.clipboard.writeText(text);
			return Promise.reject(new Error("clipboard unavailable"));
		}

		// ── pieces ─────────────────────────────────────────────────────────
		function Btn(props) {
			if (has("Button")) return h(P.Button, { variant: props.variant || "outline", size: "sm", disabled: props.disabled, onClick: props.onClick, type: "button" }, props.children);
			return h("button", { type: "button", className: "dshr-btn", disabled: props.disabled, onClick: props.onClick }, props.children);
		}
		function CopyBtn(props) {
			const [done, setDone] = React.useState(false);
			return h(Btn, { variant: "ghost", onClick: () => copyText(props.text).then(() => { setDone(true); setTimeout(() => setDone(false), 1400); }).catch(() => {}) }, done ? props.t("copied") : props.t("copy"));
		}
		function Command(props) {
			return h("div", { className: "dshr-cmd" }, h("code", { className: "dshr-code" }, props.text), h(CopyBtn, { text: props.text, t: props.t }));
		}
		function Section(props) {
			return h("section", { className: "dshr-section" },
				h("div", { className: "dshr-head" },
					h("div", null, h("h3", { className: "dshr-title" }, props.title), props.desc ? h("p", { className: "dshr-desc" }, props.desc) : null),
					props.actions || null),
				props.children);
		}
		function Item(props) {
			const mark = { ok: "✓", bad: "!", warn: "!", idle: "–" }[props.state];
			return h("div", { className: "dshr-row" },
				h("span", { className: "dshr-mark dshr-" + props.state, "aria-hidden": "true" }, mark),
				h("div", { className: "dshr-main" }, h("div", { className: "dshr-label" }, props.label), props.children));
		}
		function Hint(props) {
			return h("div", { className: "dshr-hint" }, props.children);
		}

		/** Ordered, actionable checklist built from `rea/status`. */
		function Checklist(props) {
			const { t, status } = props;
			const rea = status.rea;
			const ghidra = status.ghidra;
			const java = status.java;
			const installCmd = "npm i -g rea-agents@latest";
			const reaItem = rea.ok
				? h(Item, { state: "ok", label: t("reaLabel") }, h(Hint, null, fmt(t("reaOk"), { v: rea.version })))
				: h(Item, { state: "bad", label: t("reaLabel") },
					h(Hint, null, !rea.found ? t("reaMissing") : rea.version ? fmt(t("reaOld"), { v: rea.version, min: rea.minVersion }) : fmt(t("reaNoVersion"), { p: rea.path })),
					h(Command, { text: installCmd, t }));
			const count = status.tools && status.tools.count;
			const toolsItem = typeof count === "number"
				? h(Item, { state: count > 0 ? "ok" : rea.ok ? "warn" : "idle", label: t("toolsLabel") }, h(Hint, null, count > 0 ? fmt(t("toolsOk"), { n: count }) : t("toolsNone")))
				: h(Item, { state: "idle", label: t("toolsLabel") }, h(Hint, null, t("toolsUnknown")));
			let ghidraItem;
			if (!ghidra.configured) {
				ghidraItem = h(Item, { state: "idle", label: t("ghidraLabel") },
					h(Hint, null, fmt(t("ghidraUnset"), { s: ghidra.supported })),
					h("a", { className: "dshr-link", href: GHIDRA_RELEASES, target: "_blank", rel: "noreferrer" }, t("download") + " ↗"));
			} else if (ghidra.ok) {
				ghidraItem = h(Item, { state: "ok", label: t("ghidraLabel") }, h(Hint, null, fmt(t("ghidraOk"), { v: ghidra.version, src: ghidra.source === "settings" ? t("srcSettings") : t("srcEnv") })));
			} else {
				const why = !ghidra.exists ? fmt(t("ghidraMissing"), { d: ghidra.dir }) : ghidra.version ? fmt(t("ghidraBadVersion"), { v: ghidra.version, s: ghidra.supported }) : fmt(t("ghidraNoVersion"), { d: ghidra.dir });
				ghidraItem = h(Item, { state: "bad", label: t("ghidraLabel") }, h(Hint, null, why),
					h("a", { className: "dshr-link", href: GHIDRA_RELEASES, target: "_blank", rel: "noreferrer" }, t("download") + " ↗"));
			}
			const javaCmd = status.platform === "darwin" ? "brew install --cask temurin@21" : status.platform === "win32" ? "winget install EclipseAdoptium.Temurin.21.JDK" : "sudo apt install openjdk-21-jdk";
			const javaItem = java.ok
				? h(Item, { state: "ok", label: t("javaLabel") }, h(Hint, null, fmt(t("javaOk"), { m: java.major })))
				: !ghidra.configured
					? h(Item, { state: "idle", label: t("javaLabel") }, h(Hint, null, t("javaSkip")))
					: h(Item, { state: "bad", label: t("javaLabel") }, h(Hint, null, java.found ? fmt(t("javaOld"), { m: java.major, min: java.minMajor }) : fmt(t("javaMissing"), { min: java.minMajor })), h(Command, { text: javaCmd, t }));
			return h(React.Fragment, null, reaItem, toolsItem, ghidraItem, javaItem);
		}

		function StatusSection(props) {
			const { t } = props;
			const [state, setState] = React.useState({ loading: true, error: null, status: null });
			const load = React.useCallback(async () => {
				setState((prev) => Object.assign({}, prev, { loading: true, error: null }));
				try {
					setState({ loading: false, error: null, status: await api("status") });
				} catch (e) {
					setState({ loading: false, error: (e && e.message) || String(e), status: null });
				}
			}, []);
			React.useEffect(() => { void load(); }, [load]);
			return h(Section, {
				title: t("checkTitle"), desc: t("checkDesc"),
				actions: h(Btn, { variant: "ghost", disabled: state.loading, onClick: () => void load() }, state.loading ? t("checking") : t("recheck")),
			},
				state.error ? h("div", { className: "dshr-error" }, fmt(t("checkFailed"), { e: state.error })) : null,
				state.status ? h(Checklist, { t, status: state.status }) : null);
		}

		function TrySection(props) {
			const { t } = props;
			return h(Section, { title: t("tryTitle"), desc: t("tryDesc") },
				["try1", "try2", "try3"].map((key) => h(Command, { key, text: t(key), t })));
		}

		function SettingsSection(props) {
			const { t } = props;
			const state = props.useReaSettings ? props.useReaSettings((snapshot) => snapshot) : null;
			if (state === null || !has("SettingsForm") || !has("SettingsValueField")) {
				return h(Section, { title: t("settingsTitle"), desc: t("settingsDesc") }, h(Hint, null, t("noForm")));
			}
			const disabled = !state.writable;
			const field = (key, id, label, hint, numeric) => h(P.SettingsValueField, Object.assign({
				id, label, hint, numeric, disabled,
				overriddenLabel: t("overridden"), resetLabel: t("reset"), invalidLabel: t("invalidNumber"),
			}, state[key], {
				onEdit: (text) => props.edit(key, text),
				onReset: () => props.resetField(key),
			}));
			return h(Section, { title: t("settingsTitle"), desc: t("settingsDesc") },
				h(P.SettingsForm, {
					labels: { unavailable: t("unavailable"), readOnly: t("readOnly"), saveFailed: t("saveFailed"), save: t("save"), saving: t("saving") },
					state,
					onSave: props.save,
					onDiscard: props.discard,
					children: [
						field("ghidraInstallDir", "plugin-config-dsh-rea-ghidra", t("ghidraDir"), t("ghidraDirHint"), false),
						field("toolCallTimeoutMs", "plugin-config-dsh-rea-timeout", t("timeout"), t("timeoutHint"), true),
					],
				}));
		}

		/** The bundle page body: guide, examples, settings. */
		function ReaPage(props) {
			const t = props.t;
			if (props.view === "summary") return t("summary");
			return h("div", { className: "dshr" }, h(StatusSection, { t }), h(TrySection, { t }), h(SettingsSection, props));
		}

		// ── plugin wiring ──────────────────────────────────────────────────
		const inject = ["slots", "locale", "connection", "configForms"];

		function apply(ctx) {
			connectionSvc = ctx.connection !== undefined ? ctx.connection : ctx.get ? ctx.get("connection") : null;
			ctx.effect(() => ctx.locale.register(NS, MESSAGES), "dsh-rea: dictionaries");
			let face = () => ({});
			if (has("SettingsFormModel") && has("settingsTextField") && has("settingsNumberField") && ctx.configForms) {
				const form = new P.SettingsFormModel(ctx.configForms.get(ENTRY), [P.settingsTextField("ghidraInstallDir"), P.settingsNumberField("toolCallTimeoutMs")]);
				const store = form.bind(() => Object.assign({}, form.shell(), { ghidraInstallDir: form.field("ghidraInstallDir"), toolCallTimeoutMs: form.field("toolCallTimeoutMs") }));
				ctx.effect(() => () => form.dispose(), "dsh-rea: settings form");
				face = () => Object.assign({ hooks: { reaSettings: store } }, form.actions());
			}
			ctx.effect(() => ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: PACKAGE,
				locale: NS,
				inject: face,
			}, ReaPage)), "dsh-rea: plugin page");
		}

		exports.apply = apply;
		exports.inject = inject;
		exports.__testing = { messages: MESSAGES, ReaPage, Checklist };
		return module.exports;
	}
});
