<script lang="ts">
  import {
    Activity,
    Briefcase,
    Check,
    GitBranch,
    Globe,
    LayoutGrid,
    Monitor,
    Moon,
    Palette,
    PanelLeft,
    Sun,
    Wrench,
  } from "@lucide/svelte";
  import {
    type ApiSettings,
    type ConcordConfig,
    type ConnectionItem,
    type ConnectionsSnapshot,
    type ExitInfo,
    type LogLevel,
    type LogSample,
    type MemorySample,
    type OutboundMode,
    type ProxiesResponse,
    type ProxyEntry,
    type RuleItem,
    type RuleProvider,
    type TrafficSample,
    apiFetch,
    fetchExitInfo,
    isAuthError,
    loadApiSettings,
    resolveActiveExit,
    saveApiSettings,
    wsUrl,
  } from "./lib/api";
  import {
    DEMO_CLOSED_CONNECTIONS,
    DEMO_CONFIG,
    DEMO_CONNECTIONS,
    DEMO_DOWN_HISTORY,
    DEMO_EXIT_INFO,
    DEMO_LOGS,
    DEMO_PROXIES,
    DEMO_RULES,
    DEMO_SERVICE_DELAYS,
    DEMO_UP_HISTORY,
    DEMO_VERSION,
    isDemoMode,
  } from "./lib/demo";
  import { DICTS, type Lang, detectLang } from "./lib/i18n";
  import {
    ALL_SERVICES,
    type ServiceId,
    loadEnabledServices,
    saveEnabledServices,
  } from "./lib/services";
  import {
    type ColorSchemeStyle,
    type ContrastMode,
    DEFAULT_CONTRAST,
    DEFAULT_SCHEME,
    DEFAULT_SEED,
    DEFAULT_THEME,
    STORAGE_CONTRAST,
    STORAGE_SCHEME,
    STORAGE_SEED,
    STORAGE_SIDEBAR,
    STORAGE_THEME,
    type ThemeMode,
    applyMd3Theme,
    normalizeContrast,
    normalizeScheme,
    normalizeSeed,
    normalizeTheme,
    resolveDark,
  } from "./lib/md3";
  import { elasticPress, ripple } from "./lib/actions";
  import AccentPicker from "./lib/components/AccentPicker.svelte";
  import ConnectionDetail from "./lib/components/ConnectionDetail.svelte";
  import Connections from "./lib/components/Connections.svelte";
  import Dashboard from "./lib/components/Dashboard.svelte";
  import LoadingIndicator from "./lib/components/LoadingIndicator.svelte";
  import Login from "./lib/components/Login.svelte";
  import Proxies from "./lib/components/Proxies.svelte";
  import Rules from "./lib/components/Rules.svelte";
  import SegmentedControl from "./lib/components/SegmentedControl.svelte";
  import Tools from "./lib/components/Tools.svelte";

  type Page = "dashboard" | "proxies" | "rules" | "connections" | "tools";

  const HISTORY_LEN = 36;
  const paletteDialogId = $props.id();

  let page = $state<Page>("dashboard");
  let collapsed = $state(localStorage.getItem(STORAGE_SIDEBAR) === "collapsed");
  let lang = $state<Lang>(detectLang());
  let theme = $state<ThemeMode>(normalizeTheme(localStorage.getItem(STORAGE_THEME)));
  let seed = $state<string>(
    normalizeSeed(
      localStorage.getItem(STORAGE_SEED) ??
        localStorage.getItem("conbord.seed") ??
        localStorage.getItem("conbord.accent") ??
        DEFAULT_SEED,
    ),
  );
  let scheme = $state<ColorSchemeStyle>(
    normalizeScheme(localStorage.getItem(STORAGE_SCHEME) ?? DEFAULT_SCHEME),
  );
  let contrast = $state<ContrastMode>(
    normalizeContrast(localStorage.getItem(STORAGE_CONTRAST) ?? DEFAULT_CONTRAST),
  );
  let paletteOpen = $state(false);
  let paletteEl: HTMLDivElement | undefined = $state();
  let paletteTriggerEl: HTMLButtonElement | undefined = $state();
  let paletteDialogEl: HTMLDivElement | undefined = $state();
  let settings = $state<ApiSettings>(loadApiSettings());

  const t = $derived(DICTS[lang]);
  const pageTitle = $derived(
    page === "dashboard"
      ? t.navDashboard
      : page === "proxies"
        ? t.navProxies
        : page === "rules"
          ? t.navRules
          : page === "connections"
            ? t.navConnections
            : t.navTools,
  );
  const navItems = $derived<{ id: Page; label: string }[]>([
    { id: "dashboard", label: t.navDashboard },
    { id: "proxies", label: t.navProxies },
    { id: "rules", label: t.navRules },
    { id: "connections", label: t.navConnections },
    { id: "tools", label: t.navTools },
  ]);

  type AuthState = "checking" | "required" | "authenticated";

  const demoMode = isDemoMode();

  let authState = $state<AuthState>(demoMode ? "authenticated" : "checking");
  let authError = $state<"invalid" | "unreachable" | null>(null);
  let authSubmitting = $state(false);
  let authSeq = 0;
  let skipNextSettingsRefresh = false;

  let connected = $state(demoMode);
  let coreName = $state(demoMode ? "concord" : "");
  let version = $state(demoMode ? DEMO_VERSION : "");
  let config = $state<ConcordConfig | null>(demoMode ? { ...DEMO_CONFIG } : null);
  let proxies = $state<Record<string, ProxyEntry>>(demoMode ? { ...DEMO_PROXIES } : {});
  let rules = $state<RuleItem[]>(demoMode ? [...DEMO_RULES] : []);
  let providers = $state<RuleProvider[]>([]);
  let logLevel = $state<LogLevel>("info");

  const EXIT_CACHE_TTL_MS = 5 * 60_000;
  const EXIT_STALE_MS = 60_000;
  const EXIT_DEBOUNCE_MS = 350;
  const PROXY_POLL_MS = 8000;

  let exitInfo = $state<ExitInfo | null>(demoMode ? { ...DEMO_EXIT_INFO } : null);
  let exitLoading = $state(false);
  let lastExitKey = "";
  let exitSeq = 0;
  let exitTimer = 0;
  const exitCache = new Map<string, { info: ExitInfo; ts: number }>();
  let closeConnections = $state(localStorage.getItem("conbord.closeConnections") !== "0");

  let upHistory = $state<number[]>(demoMode ? [...DEMO_UP_HISTORY] : Array(HISTORY_LEN).fill(0));
  let downHistory = $state<number[]>(demoMode ? [...DEMO_DOWN_HISTORY] : Array(HISTORY_LEN).fill(0));
  let upPeak = $state(demoMode ? 74000 : 0);
  let downPeak = $state(demoMode ? 2240000 : 0);
  let upTotal = $state(demoMode ? 1288490188 : 0);
  let downTotal = $state(demoMode ? 9234179686 : 0);
  let memBytes = $state(demoMode ? 65431142 : 0);
  let memPeak = $state(demoMode ? 81893785 : 0);
  let connections = $state<ConnectionItem[]>(demoMode ? [...DEMO_CONNECTIONS] : []);
  let closedConnections = $state<ConnectionItem[]>(demoMode ? [...DEMO_CLOSED_CONNECTIONS] : []);
  let connSpeeds = $state<Record<string, { up: number; down: number }>>({});
  let inspecting = $state<{ item: ConnectionItem; isLive: boolean } | null>(null);
  let logs = $state<LogSample[]>(demoMode ? [...DEMO_LOGS] : []);
  let paused = $state(false);

  let testingGroup = $state<string | null>(null);
  let updatingProvider = $state<string | null>(null);
  let enabledServices = $state<ServiceId[]>(loadEnabledServices());
  let serviceDelays = $state<Record<string, { delay: number; via: string } | null>>(
    demoMode ? { ...DEMO_SERVICE_DELAYS } : {},
  );
  let servicesProbed = demoMode;

  let prevConnsMap = new Map<string, ConnectionItem>();
  let prevConnsTs = Date.now();
  let logSeq = 0;

  // Persist sidebar collapsed state & gate transitions until after first paint
  $effect(() => {
    const root = document.documentElement;
    const next = collapsed ? "collapsed" : "expanded";
    root.dataset.sidebar = next;
    localStorage.setItem(STORAGE_SIDEBAR, next);
  });

  $effect(() => {
    const raf = requestAnimationFrame(() => {
      document.documentElement.dataset.sidebarReady = "true";
    });
    return () => cancelAnimationFrame(raf);
  });

  // Persist language
  $effect(() => {
    localStorage.setItem("conbord.lang", lang);
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang === "ja" ? "ja" : "en";
  });

  // Apply theme, HCT seed color, scheme, and contrast (M3 Expressive Spec 2025)
  $effect(() => {
    localStorage.setItem(STORAGE_THEME, theme);
    localStorage.setItem(STORAGE_SEED, seed);
    localStorage.setItem(STORAGE_SCHEME, scheme);
    localStorage.setItem(STORAGE_CONTRAST, contrast);
    const apply = () => applyMd3Theme(seed, resolveDark(theme), scheme, contrast);
    apply();
    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  });

  function closePalette(restoreFocus = false) {
    paletteOpen = false;
    if (restoreFocus) {
      queueMicrotask(() => paletteTriggerEl?.focus());
    }
  }

  // Close palette popover on outside click / Escape
  $effect(() => {
    if (!paletteOpen) return;
    queueMicrotask(() => paletteDialogEl?.focus());
    const onDown = (e: PointerEvent) => {
      if (paletteEl && !paletteEl.contains(e.target as Node)) closePalette(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closePalette(true);
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  });

  const activeExitKey = $derived(
    config && Object.keys(proxies).length > 0
      ? `${config.mode}:${resolveActiveExit(config.mode, proxies)}`
      : "",
  );

  function clearExitTimer() {
    window.clearTimeout(exitTimer);
    exitTimer = 0;
  }

  async function refreshExit(manual = false) {
    if (demoMode) return;
    if (manual) clearExitTimer();
    const key = activeExitKey;
    const seq = ++exitSeq;
    exitLoading = true;
    try {
      const res = await fetchExitInfo();
      if (seq !== exitSeq) return;
      if (res) {
        if (key) exitCache.set(key, { info: res, ts: Date.now() });
        exitInfo = res;
      }
    } finally {
      if (seq === exitSeq) exitLoading = false;
    }
  }

  $effect(() => {
    if (demoMode || !connected || !activeExitKey) return;
    if (activeExitKey === lastExitKey) return;
    lastExitKey = activeExitKey;
    clearExitTimer();

    const cached = exitCache.get(activeExitKey);
    const now = Date.now();
    if (cached && now - cached.ts < EXIT_CACHE_TTL_MS) {
      exitInfo = cached.info;
      if (now - cached.ts < EXIT_STALE_MS) {
        exitLoading = false;
        return;
      }
    } else {
      exitInfo = null;
      exitLoading = true;
    }

    const key = activeExitKey;
    exitTimer = window.setTimeout(() => {
      if (key === activeExitKey) void refreshExit(false);
    }, EXIT_DEBOUNCE_MS);
  });

  // Poll /proxies while the tab is visible so Auto (smart / url-test) switches propagate automatically.
  $effect(() => {
    if (demoMode || paused || authState !== "authenticated") return;
    const onVisible = () => {
      if (!document.hidden && connected) void refreshProxies();
    };
    const id = window.setInterval(onVisible, PROXY_POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  });

  $effect(() => {
    return () => clearExitTimer();
  });

  function requireAuth(errorKind: "invalid" | "unreachable" | null = null) {
    connected = false;
    authError = errorKind;
    authState = "required";
  }

  async function refreshStatic(options?: {
    targetSettings?: ApiSettings;
    fromLogin?: boolean;
  }) {
    if (demoMode) return;
    const cur = options?.targetSettings ?? settings;
    const seq = ++authSeq;
    if (options?.fromLogin) {
      authSubmitting = true;
      authError = null;
    }
    try {
      const ver = await apiFetch<{ version: string }>("/version", cur);
      if (seq !== authSeq) return;
      const [root, cfg, px, rl, pr] = await Promise.all([
        apiFetch<{ hello?: string }>("/", cur).catch(() => ({ hello: "" })),
        apiFetch<ConcordConfig>("/configs", cur),
        apiFetch<ProxiesResponse>("/proxies", cur),
        apiFetch<{ rules: RuleItem[] }>("/rules", cur),
        apiFetch<{ providers: Record<string, RuleProvider> }>("/providers/rules", cur).catch(
          () => ({ providers: {} }),
        ),
      ]);
      if (seq !== authSeq) return;
      coreName = root?.hello ?? "";
      version = ver?.version ?? "";
      config = cfg;
      if (cfg?.["log-level"]) logLevel = cfg["log-level"];
      proxies = px?.proxies ?? {};
      rules = rl?.rules ?? [];
      providers = Object.entries(pr?.providers ?? {}).map(([name, p]) => ({ ...p, name }));
      if (options?.fromLogin) {
        saveApiSettings(cur);
        skipNextSettingsRefresh = true;
        settings = cur;
        exitCache.clear();
        lastExitKey = "";
        servicesProbed = false;
      }
      authError = null;
      authState = "authenticated";
      connected = true;
    } catch (err) {
      if (seq !== authSeq) return;
      if (isAuthError(err)) {
        const showInvalid = Boolean(options?.fromLogin || cur.secret);
        requireAuth(showInvalid ? "invalid" : null);
      } else if (options?.fromLogin || authState === "required") {
        requireAuth("unreachable");
      } else {
        connected = false;
        authState = "authenticated";
      }
    } finally {
      if (seq === authSeq && options?.fromLogin) {
        authSubmitting = false;
      }
    }
  }

  async function refreshProxies() {
    try {
      const px = await apiFetch<ProxiesResponse>("/proxies", settings);
      proxies = px?.proxies ?? {};
    } catch (err) {
      if (isAuthError(err)) requireAuth("invalid");
    }
  }

  async function refreshRules() {
    try {
      const rl = await apiFetch<{ rules: RuleItem[] }>("/rules", settings);
      rules = rl?.rules ?? [];
    } catch (err) {
      if (isAuthError(err)) requireAuth("invalid");
    }
  }

  function toggleService(id: ServiceId) {
    const exists = enabledServices.includes(id);
    if (exists && enabledServices.length <= 1) return;
    const next = exists
      ? enabledServices.filter((s) => s !== id)
      : [...enabledServices, id];
    enabledServices = next;
    saveEnabledServices(next);
    if (!exists) probeService(id);
  }

  function channelForService(id: ServiceId): string {
    const mode = config?.mode ?? "rule";
    if (mode === "direct") return "DIRECT";
    if (mode === "global") return "GLOBAL";
    const def = ALL_SERVICES.find((s) => s.id === id);
    if (def?.directInRuleMode) return "DIRECT";
    if (def?.group && proxies[def.group]) return def.group;
    return proxies.Proxy ? "Proxy" : "GLOBAL";
  }

  async function probeService(id: ServiceId) {
    if (demoMode) return;
    const svc = ALL_SERVICES.find((s) => s.id === id);
    if (!svc) return;
    const via = channelForService(id);
    try {
      const res = await apiFetch<{ delay: number }>(
        `/proxies/${encodeURIComponent(via)}/delay?url=${encodeURIComponent(svc.url)}&timeout=4000`,
        settings,
      );
      serviceDelays = { ...serviceDelays, [id]: { delay: res.delay, via } };
    } catch {
      serviceDelays = { ...serviceDelays, [id]: { delay: 0, via } };
    }
  }

  async function testServices() {
    if (demoMode) return;
    await Promise.all(enabledServices.map((id) => probeService(id)));
  }

  $effect(() => {
    void settings;
    if (skipNextSettingsRefresh) {
      skipNextSettingsRefresh = false;
      return;
    }
    exitCache.clear();
    lastExitKey = "";
    refreshStatic();
  });

  $effect(() => {
    if (connected && config && Object.keys(proxies).length > 0 && !servicesProbed) {
      servicesProbed = true;
      testServices();
    }
  });

  // WebSocket streams (traffic / memory / connections)
  $effect(() => {
    const curSettings = settings;
    if (demoMode || paused || authState !== "authenticated") return;

    let closed = false;
    const sockets: WebSocket[] = [];
    const timers: number[] = [];

    const connect = (path: string, onMsg: (raw: string) => void) => {
      const open = () => {
        if (closed) return;
        const ws = new WebSocket(wsUrl(path, curSettings));
        sockets.push(ws);
        ws.onopen = () => {
          connected = true;
        };
        ws.onmessage = (ev) => {
          if (typeof ev.data === "string") onMsg(ev.data);
        };
        ws.onclose = () => {
          if (!closed) {
            timers.push(window.setTimeout(open, 2500));
          }
        };
      };
      open();
    };

    connect("/traffic", (raw) => {
      try {
        const s = JSON.parse(raw) as TrafficSample;
        upHistory = [...upHistory.slice(-(HISTORY_LEN - 1)), s.up];
        downHistory = [...downHistory.slice(-(HISTORY_LEN - 1)), s.down];
        upPeak = Math.max(upPeak, s.up);
        downPeak = Math.max(downPeak, s.down);
      } catch {
        // ignore
      }
    });

    connect("/memory", (raw) => {
      try {
        const m = JSON.parse(raw) as MemorySample;
        memBytes = m.inuse;
        memPeak = Math.max(memPeak, m.inuse);
      } catch {
        // ignore
      }
    });

    connect("/connections", (raw) => {
      try {
        const snap = JSON.parse(raw) as ConnectionsSnapshot;
        const list = snap.connections ?? [];
        const now = Date.now();
        const dt = Math.max(0.2, (now - prevConnsTs) / 1000);
        prevConnsTs = now;

        const speeds: Record<string, { up: number; down: number }> = {};
        for (const c of list) {
          const prev = prevConnsMap.get(c.id);
          speeds[c.id] = prev
            ? {
                up: Math.max(0, (c.upload - prev.upload) / dt),
                down: Math.max(0, (c.download - prev.download) / dt),
              }
            : { up: 0, down: 0 };
        }
        connSpeeds = speeds;

        upTotal = snap.uploadTotal ?? 0;
        downTotal = snap.downloadTotal ?? 0;
        connections = list;

        const nextMap = new Map(list.map((c) => [c.id, c]));
        const ended: ConnectionItem[] = [];
        prevConnsMap.forEach((old, id) => {
          if (!nextMap.has(id)) ended.push(old);
        });
        prevConnsMap = nextMap;
        if (ended.length > 0) {
          closedConnections = [...ended, ...closedConnections].slice(0, 80);
        }
      } catch {
        // ignore
      }
    });

    return () => {
      closed = true;
      timers.forEach((t) => window.clearTimeout(t));
      sockets.forEach((ws) => ws.close());
    };
  });

  // Separate /logs WebSocket so changing logLevel reconnects cleanly
  $effect(() => {
    const curSettings = settings;
    const lvl = logLevel;
    if (demoMode || paused || authState !== "authenticated") return;

    let closed = false;
    let timer = 0;
    let ws: WebSocket | undefined;

    const open = () => {
      if (closed) return;
      ws = new WebSocket(wsUrl(`/logs?level=${encodeURIComponent(lvl)}`, curSettings));
      ws.onmessage = (ev) => {
        if (typeof ev.data !== "string") return;
        try {
          const l = JSON.parse(ev.data) as { type: string; payload: string };
          const id = ++logSeq;
          const time = new Date().toLocaleTimeString([], { hour12: false });
          logs = [{ id, time, ...l }, ...logs].slice(0, 180);
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        if (!closed) timer = window.setTimeout(open, 2500);
      };
    };
    open();

    return () => {
      closed = true;
      window.clearTimeout(timer);
      ws?.close();
    };
  });

  $effect(() => {
    localStorage.setItem("conbord.closeConnections", closeConnections ? "1" : "0");
  });

  async function closeGroupConnections(group: string) {
    const targets = connections.filter((c) => c.chains?.includes(group));
    if (targets.length === 0) return;
    await Promise.allSettled(
      targets.map((c) =>
        apiFetch(`/connections/${encodeURIComponent(c.id)}`, settings, { method: "DELETE" }),
      ),
    );
  }

  async function handleChangeMode(mode: OutboundMode) {
    if (config) config = { ...config, mode };
    if (demoMode) return;
    await apiFetch("/configs", settings, {
      method: "PATCH",
      body: JSON.stringify({ mode }),
    }).catch(() => refreshStatic());
    if (closeConnections) {
      await apiFetch("/connections", settings, { method: "DELETE" }).catch(() => {});
    }
    await refreshProxies();
  }

  async function handlePatchConfig(patch: Partial<ConcordConfig>) {
    if (config) config = { ...config, ...patch };
    if (demoMode) return;
    await apiFetch("/configs", settings, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }).catch(() => refreshStatic());
  }

  async function handleChangeLogLevel(next: LogLevel) {
    logLevel = next;
    await handlePatchConfig({ "log-level": next });
  }

  async function handleSelectProxy(group: string, node: string) {
    if (demoMode) {
      if (proxies[group]) proxies = { ...proxies, [group]: { ...proxies[group], now: node } };
      return;
    }
    await apiFetch(`/proxies/${encodeURIComponent(group)}`, settings, {
      method: "PUT",
      body: JSON.stringify({ name: node }),
    });
    if (closeConnections) {
      await closeGroupConnections(group);
    }
    await refreshProxies();
  }

  async function handleClearPin(group: string) {
    await apiFetch(`/proxies/${encodeURIComponent(group)}`, settings, {
      method: "DELETE",
    }).catch(() => {});
    if (closeConnections) {
      await closeGroupConnections(group);
    }
    await refreshProxies();
  }

  async function handleTestGroup(group: string) {
    testingGroup = group;
    try {
      await apiFetch(
        `/group/${encodeURIComponent(group)}/delay?url=${encodeURIComponent("https://www.gstatic.com/generate_204")}&timeout=4000`,
        settings,
      );
    } catch {
      // ignore timeout errors
    } finally {
      await refreshProxies();
      testingGroup = null;
    }
  }

  async function handleTestNode(node: string) {
    try {
      await apiFetch(
        `/proxies/${encodeURIComponent(node)}/delay?url=${encodeURIComponent("https://www.gstatic.com/generate_204")}&timeout=4000`,
        settings,
      );
    } catch {
      // ignore
    } finally {
      await refreshProxies();
    }
  }

  async function handleCloseOne(id: string) {
    await apiFetch(`/connections/${encodeURIComponent(id)}`, settings, {
      method: "DELETE",
    }).catch(() => {});
  }

  async function handleCloseAll() {
    await apiFetch("/connections", settings, { method: "DELETE" }).catch(() => {});
  }

  async function handleUpdateProvider(name: string) {
    updatingProvider = name;
    try {
      await apiFetch(`/providers/rules/${encodeURIComponent(name)}`, settings, {
        method: "PUT",
      });
      await refreshStatic();
    } finally {
      updatingProvider = null;
    }
  }

  async function handleToggleRule(index: number, disabled: boolean) {
    rules = rules.map((r, i) =>
      (r.index ?? i) === index ? { ...r, extra: { ...r.extra, disabled } } : r,
    );
    if (demoMode) return;
    await apiFetch("/rules/disable", settings, {
      method: "PATCH",
      body: JSON.stringify({ [String(index)]: disabled }),
    }).catch(() => refreshRules());
  }

  async function handleFlushDns() {
    await apiFetch("/cache/dns/flush", settings, { method: "POST" }).catch(() => {});
  }

  async function handleFlushFakeIp() {
    await apiFetch("/cache/fakeip/flush", settings, { method: "POST" }).catch(() => {});
  }

  function handleSaveSettings(next: ApiSettings) {
    saveApiSettings(next);
    settings = next;
  }

  function handleLoginSubmit(next: ApiSettings) {
    void refreshStatic({ targetSettings: next, fromLogin: true });
  }

  function handleSignOut() {
    const cleared: ApiSettings = { baseUrl: settings.baseUrl, secret: "" };
    saveApiSettings(cleared);
    settings = cleared;
    coreName = "";
    version = "";
    config = null;
    proxies = {};
    rules = [];
    providers = [];
    connections = [];
    closedConnections = [];
    logs = [];
    servicesProbed = false;
    exitCache.clear();
    lastExitKey = "";
    exitInfo = null;
    requireAuth(null);
  }

  const inspectingLive = $derived(
    inspecting ? connections.find((c) => c.id === inspecting!.item.id) : undefined,
  );
</script>

{#snippet sunIcon()}<Sun class="h-3.5 w-3.5" />{/snippet}
{#snippet moonIcon()}<Moon class="h-3.5 w-3.5" />{/snippet}
{#snippet autoIcon()}<Monitor class="h-3.5 w-3.5" />{/snippet}

{#snippet navIcon(id: Page, active = false)}
  {#if id === "dashboard"}
    <LayoutGrid class="h-[18px] w-[18px]" strokeWidth={active ? 2.3 : 1.9} />
  {:else if id === "proxies"}
    <Globe class="h-[18px] w-[18px]" strokeWidth={active ? 2.3 : 1.9} />
  {:else if id === "rules"}
    <GitBranch class="h-[18px] w-[18px]" strokeWidth={active ? 2.3 : 1.9} />
  {:else if id === "connections"}
    <Activity class="h-[18px] w-[18px]" strokeWidth={active ? 2.3 : 1.9} />
  {:else}
    <Briefcase class="h-[18px] w-[18px]" strokeWidth={active ? 2.3 : 1.9} />
  {/if}
{/snippet}

{#if authState === "checking"}
  <div class="flex min-h-dvh w-full items-center justify-center bg-[var(--md-canvas)] text-[var(--md-on-surface)]">
    <LoadingIndicator size={52} contained label={t.loading} />
  </div>
{:else if authState === "required"}
  <Login
    {t}
    {lang}
    onChangeLang={(v) => (lang = v)}
    {theme}
    onChangeTheme={(v) => (theme = v)}
    {settings}
    errorKind={authError}
    submitting={authSubmitting}
    onSubmit={handleLoginSubmit}
  />
{:else}
<div class="flex h-dvh min-h-dvh w-full overflow-hidden bg-[var(--md-canvas)] text-[var(--md-on-surface)] md:bg-[var(--md-sidebar)]">
  <!-- Desktop Sidebar (CSS-driven state to prevent refresh flash & icon jump) -->
  <aside
    class="app-sidebar hidden shrink-0 flex-col overflow-hidden bg-[var(--md-sidebar)] px-2.5 py-2.5 md:flex"
  >
    <div class="mb-2 flex items-center pt-1">
      <button
        type="button"
        onclick={() => (collapsed = !collapsed)}
        {@attach ripple}
        {@attach elasticPress}
        title={collapsed ? t.expandSidebar : t.collapseSidebar}
        aria-label={collapsed ? t.expandSidebar : t.collapseSidebar}
        aria-expanded={!collapsed}
        class="md-state md-focus grid h-9 w-[44px] shrink-0 cursor-pointer place-items-center rounded-full border-none bg-transparent text-[var(--md-on-surface-muted)]"
      >
        <PanelLeft class="h-[18px] w-[18px]" />
      </button>
      <span class="sidebar-label truncate pl-1 text-[14px] font-bold tracking-[-0.015em] whitespace-nowrap text-[var(--md-on-surface)]">
        conbord
      </span>
    </div>

    <nav class="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden">
      {#each navItems as item (item.id)}
        {const active = $derived(page === item.id)}
        <button
          type="button"
          onclick={() => (page = item.id)}
          {@attach ripple}
          title={collapsed ? item.label : undefined}
          aria-current={active ? "page" : undefined}
          class="md-state md-focus relative flex h-[44px] w-full shrink-0 cursor-pointer items-center overflow-hidden rounded-full px-0 text-[13.5px] transition-colors duration-[var(--md-motion-effects-fast-dur)] [transition-timing-function:var(--md-motion-effects-fast)] {active
            ? 'bg-[var(--md-secondary-container)] font-semibold text-[var(--md-on-secondary-container)]'
            : 'font-medium text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)]'}"
        >
          <span class="grid h-[44px] w-[44px] shrink-0 place-items-center">{@render navIcon(item.id, active)}</span>
          <span class="sidebar-label truncate pr-3 whitespace-nowrap">{item.label}</span>
        </button>
      {/each}
    </nav>

    <div class="sidebar-footer mt-2 border-t border-[var(--md-outline-variant)] pt-2">
      <div>
        <button
          type="button"
          onclick={() => (page = "tools")}
          class="md-state md-focus flex h-[38px] w-full cursor-pointer items-center overflow-hidden rounded-full px-0 text-[11.5px] whitespace-nowrap text-[var(--md-on-surface-subtle)]"
        >
          <span class="grid h-[38px] w-[44px] shrink-0 place-items-center">
            <Wrench class="h-3.5 w-3.5" />
          </span>
          <span class="truncate pr-3">{coreName || "core"} {version || t.offline}</span>
        </button>
      </div>
    </div>
  </aside>

  <!-- Main Content -->
  <div class="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--md-canvas)] md:rounded-l-[28px]">
    <header class="relative z-30 flex h-[64px] shrink-0 items-center justify-between gap-4 px-4 sm:px-6 md:rounded-tl-[28px]">
      <h1 class="truncate text-[22px] leading-[28px] font-bold tracking-[-0.025em]">
        {pageTitle}
      </h1>
      <div class="flex items-center gap-2">
        <div bind:this={paletteEl} class="relative z-40">
          <button
            bind:this={paletteTriggerEl}
            type="button"
            onclick={() => (paletteOpen = !paletteOpen)}
            {@attach ripple}
            {@attach elasticPress}
            title={t.themeButton}
            aria-label={t.appearanceSettings}
            aria-expanded={paletteOpen}
            aria-controls={paletteDialogId}
            class="md-state md-focus grid h-10 w-10 cursor-pointer place-items-center rounded-full border-none bg-[var(--md-surface)] text-[var(--md-on-surface-muted)] shadow-[var(--md-card-shadow)] transition-colors duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)] hover:text-[var(--md-primary)]"
          >
            <Palette class="h-[18px] w-[18px]" />
          </button>
          {#if paletteOpen}
            <div
              bind:this={paletteDialogEl}
              id={paletteDialogId}
              role="dialog"
              tabindex="-1"
              aria-label={t.appearanceSettings}
              class="md-modal-enter absolute top-12 right-0 z-50 flex w-[min(320px,calc(100vw-2rem))] origin-top-right flex-col gap-3 rounded-[28px] bg-[var(--md-surface)] p-4 shadow-[var(--md-modal-shadow)] outline-none transition-colors duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)]"
            >
              <div class="text-[14px] font-bold tracking-[-0.01em] text-[var(--md-on-surface)]">
                {t.appearance}
              </div>
              <SegmentedControl
                compact
                fullWidth
                ariaLabel={t.themeMode}
                value={theme}
                onchange={(v) => (theme = v)}
                options={[
                  { value: "light", label: t.light, icon: sunIcon },
                  { value: "dark", label: t.dark, icon: moonIcon },
                  { value: "system", label: t.auto, icon: autoIcon },
                ]}
              />
              <div class="flex flex-col gap-1.5 rounded-[20px] bg-[var(--md-surface-low)] p-3 transition-colors duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)]">
                <span class="text-[11px] font-semibold text-[var(--md-on-surface-subtle)]">
                  {t.language}
                </span>
                <SegmentedControl
                  compact
                  fullWidth
                  ariaLabel={t.language}
                  value={lang}
                  onchange={(v) => (lang = v)}
                  options={[
                    { value: "en", label: "EN" },
                    { value: "zh", label: "中文" },
                    { value: "ja", label: "日本語" },
                  ]}
                />
              </div>
              <div class="flex flex-col gap-2 rounded-[20px] bg-[var(--md-surface-low)] p-3 transition-colors duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)]">
                <span class="text-[12px] font-semibold text-[var(--md-on-surface-muted)]">
                  {t.seedColorStyle}
                </span>
                <AccentPicker
                  {t}
                  {seed}
                  {scheme}
                  {contrast}
                  onSeed={(v) => (seed = v)}
                  onScheme={(v) => (scheme = v)}
                  onContrast={(v) => (contrast = v)}
                />
              </div>
            </div>
          {/if}
        </div>
        <button
          type="button"
          onclick={() => {
            refreshStatic();
            testServices();
            refreshExit(true);
          }}
          {@attach ripple}
          {@attach elasticPress}
          title={connected ? t.connectedRefresh : t.disconnected}
          aria-label={connected ? t.connectedRefresh : t.disconnected}
          class="md-state md-focus grid h-10 w-10 cursor-pointer place-items-center rounded-full border-none {connected
            ? 'bg-[var(--md-mint)] text-[var(--md-on-mint)]'
            : 'bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)]'}"
        >
          <Check class="h-[18px] w-[18px]" strokeWidth={2.6} />
        </button>
      </div>
    </header>

    <main class="flex-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom,0px)+5.75rem)] sm:px-6 md:pb-6">
      {#if page === "dashboard"}
        <Dashboard
          {t}
          {lang}
          {connected}
          {coreName}
          {version}
          {config}
          {proxies}
          {exitInfo}
          {exitLoading}
          onRefreshExit={() => refreshExit(true)}
          {upHistory}
          {downHistory}
          {upPeak}
          {downPeak}
          {upTotal}
          {downTotal}
          {memBytes}
          {memPeak}
          {connections}
          {closedConnections}
          {logs}
          {paused}
          onTogglePause={() => (paused = !paused)}
          onChangeMode={handleChangeMode}
          onPatchConfig={handlePatchConfig}
          onNavigate={(p) => (page = p)}
          onInspectConnection={(item, isLive) => (inspecting = { item, isLive })}
          {enabledServices}
          onToggleService={toggleService}
          {serviceDelays}
          onTestServices={testServices}
        />
      {:else if page === "proxies"}
        <Proxies
          {t}
          {proxies}
          {testingGroup}
          onSelect={handleSelectProxy}
          onClearPin={handleClearPin}
          onTestGroup={handleTestGroup}
          onTestNode={handleTestNode}
        />
      {:else if page === "connections"}
        <Connections
          {t}
          {connections}
          {closedConnections}
          onCloseOne={handleCloseOne}
          onCloseAll={handleCloseAll}
          onInspect={(item, isLive) => (inspecting = { item, isLive })}
        />
      {:else if page === "rules"}
        <Rules
          {t}
          {rules}
          {providers}
          {updatingProvider}
          onUpdateProvider={handleUpdateProvider}
          onToggleRule={handleToggleRule}
        />
      {:else}
        <Tools
          {t}
          {lang}
          onChangeLang={(v) => (lang = v)}
          {connected}
          {paused}
          {settings}
          {config}
          onSaveSettings={handleSaveSettings}
          onSignOut={handleSignOut}
          onPatchConfig={handlePatchConfig}
          {closeConnections}
          onChangeCloseConnections={(v) => (closeConnections = v)}
          onFlushDns={handleFlushDns}
          onFlushFakeIp={handleFlushFakeIp}
          {theme}
          onChangeTheme={(v) => (theme = v)}
          {seed}
          {scheme}
          {contrast}
          onChangeSeed={(v) => (seed = v)}
          onChangeScheme={(v) => (scheme = v)}
          onChangeContrast={(v) => (contrast = v)}
          {logs}
          {logLevel}
          onChangeLogLevel={handleChangeLogLevel}
          onClearLogs={() => (logs = [])}
        />
      {/if}
    </main>

    {#if inspecting}
      {const item = $derived(inspectingLive ?? inspecting.item)}
      {const isLive = $derived(Boolean(inspectingLive))}
      {const speed = $derived(connSpeeds[item.id] ?? { up: 0, down: 0 })}
      <ConnectionDetail
        {t}
        {item}
        {isLive}
        upSpeed={isLive ? speed.up : 0}
        downSpeed={isLive ? speed.down : 0}
        {proxies}
        onClose={() => (inspecting = null)}
        onDisconnect={handleCloseOne}
      />
    {/if}

    <!-- Mobile Flexible Navigation Bar (M3 Expressive: 5 destinations, 64px height, secondaryContainer pill, secondary active label) -->
    <div class="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] z-30 flex justify-center px-3 md:hidden">
      <nav
        aria-label={t.navDashboard}
        class="pointer-events-auto flex h-[64px] w-full max-w-[390px] items-center justify-around rounded-full bg-[var(--md-surface-high)] px-2 shadow-[var(--md-modal-shadow)]"
      >
        {#each navItems as item (item.id)}
          {const active = $derived(page === item.id)}
          <button
            type="button"
            onclick={() => (page = item.id)}
            {@attach ripple}
            aria-current={active ? "page" : undefined}
            class="md-state md-focus flex h-full flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-full px-1 text-[11px] leading-none transition-colors duration-[var(--md-motion-effects-fast-dur)] [transition-timing-function:var(--md-motion-effects-fast)] {active
              ? 'font-semibold text-[var(--md-secondary)]'
              : 'font-medium text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)]'}"
          >
            <span
              class="grid h-[30px] w-[52px] place-items-center rounded-full [transition-property:background-color,color,transform] [transition-duration:var(--md-motion-effects-fast-dur),var(--md-motion-effects-fast-dur),var(--md-motion-spatial-fast-dur)] [transition-timing-function:var(--md-motion-effects-fast),var(--md-motion-effects-fast),var(--md-motion-spatial-fast)] {active
                ? 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
                : 'bg-transparent text-inherit'}"
            >
              {@render navIcon(item.id, active)}
            </span>
            <span class="truncate">{item.label.split(" ")[0]}</span>
          </button>
        {/each}
      </nav>
    </div>
  </div>
</div>
{/if}
