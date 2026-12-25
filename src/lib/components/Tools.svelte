<script lang="ts">
  import {
    Eraser,
    Globe,
    Monitor,
    Moon,
    Search,
    Server,
    SlidersHorizontal,
    Sun,
  } from "@lucide/svelte";
  import {
    type ApiSettings,
    type ConcordConfig,
    type DnsResponse,
    type FindProcessMode,
    type LogLevel,
    type LogSample,
    apiFetch,
  } from "../api";
  import { type Dict, type Lang } from "../i18n";
  import { type ColorSchemeStyle, type ContrastMode, type ThemeMode } from "../md3";
  import { elasticPress, ripple } from "../actions";
  import AccentPicker from "./AccentPicker.svelte";
  import SegmentedControl from "./SegmentedControl.svelte";
  import Switch from "./Switch.svelte";

  interface Props {
    t: Dict;
    lang: Lang;
    onChangeLang: (l: Lang) => void;
    connected: boolean;
    paused: boolean;
    settings: ApiSettings;
    config: ConcordConfig | null;
    onSaveSettings: (next: ApiSettings) => void;
    onSignOut: () => void;
    onPatchConfig: (patch: Partial<ConcordConfig>) => void;
    closeConnections: boolean;
    onChangeCloseConnections: (next: boolean) => void;
    onFlushDns: () => Promise<void>;
    onFlushFakeIp: () => Promise<void>;
    theme: ThemeMode;
    onChangeTheme: (t: ThemeMode) => void;
    seed: string;
    scheme: ColorSchemeStyle;
    contrast: ContrastMode;
    onChangeSeed: (hex: string) => void;
    onChangeScheme: (s: ColorSchemeStyle) => void;
    onChangeContrast: (c: ContrastMode) => void;
    logs: LogSample[];
    logLevel: LogLevel;
    onChangeLogLevel: (l: LogLevel) => void;
    onClearLogs: () => void;
  }

  let {
    t,
    lang,
    onChangeLang,
    connected,
    paused,
    settings,
    config,
    onSaveSettings,
    onSignOut,
    onPatchConfig,
    closeConnections,
    onChangeCloseConnections,
    onFlushDns,
    onFlushFakeIp,
    theme,
    onChangeTheme,
    seed,
    scheme,
    contrast,
    onChangeSeed,
    onChangeScheme,
    onChangeContrast,
    logs,
    logLevel,
    onChangeLogLevel,
    onClearLogs,
  }: Props = $props();

  let baseUrl = $state("");
  let secret = $state("");
  let saved = $state(false);

  $effect(() => {
    baseUrl = settings.baseUrl;
    secret = settings.secret;
  });

  let dnsName = $state("example.com");
  let dnsType = $state<"A" | "AAAA">("A");
  let dnsResult = $state<DnsResponse | null>(null);
  let dnsErr = $state<string | null>(null);
  let querying = $state(false);

  let flushed = $state<"dns" | "fakeip" | null>(null);
  let logFilter = $state<"all" | "info" | "warning" | "error">("all");

  const visibleLogs = $derived(
    logFilter === "all" ? logs : logs.filter((l) => l.type.toLowerCase() === logFilter),
  );

  const emptyLogMessage = $derived(
    !connected || paused
      ? t.streamOffline
      : t.noLogsAtLevel(logFilter === "all" ? logLevel : logFilter),
  );

  function handleSave(e: SubmitEvent) {
    e.preventDefault();
    onSaveSettings({ baseUrl, secret });
    saved = true;
    window.setTimeout(() => (saved = false), 1200);
  }

  async function handleDns(e: SubmitEvent) {
    e.preventDefault();
    if (!dnsName.trim()) return;
    querying = true;
    dnsErr = null;
    try {
      dnsResult = await apiFetch<DnsResponse>(
        `/dns/query?name=${encodeURIComponent(dnsName.trim())}&type=${dnsType}`,
        settings,
      );
    } catch (err) {
      dnsErr = err instanceof Error ? err.message : String(err);
      dnsResult = null;
    } finally {
      querying = false;
    }
  }

  async function runFlush(kind: "dns" | "fakeip") {
    if (kind === "dns") await onFlushDns();
    else await onFlushFakeIp();
    flushed = kind;
    window.setTimeout(() => {
      if (flushed === kind) flushed = null;
    }, 1400);
  }
</script>

{#snippet sunIcon()}<Sun class="h-3.5 w-3.5" />{/snippet}
{#snippet moonIcon()}<Moon class="h-3.5 w-3.5" />{/snippet}
{#snippet autoIcon()}<Monitor class="h-3.5 w-3.5" />{/snippet}

<div class="md-page-enter flex flex-col gap-4 pb-6">
  <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
    <!-- Controller & Theme -->
    <div class="md-card flex flex-col gap-4 p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="inline-flex items-center gap-2 text-[16px] font-bold">
          <Server class="h-4 w-4 text-[var(--md-on-surface-muted)]" />
          {t.controllerTheme}
        </h2>
        <SegmentedControl
          compact
          ariaLabel={t.themeMode}
          value={theme}
          onchange={onChangeTheme}
          options={[
            { value: "light", label: t.light, icon: sunIcon },
            { value: "dark", label: t.dark, icon: moonIcon },
            { value: "system", label: t.auto, icon: autoIcon },
          ]}
        />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-[var(--md-surface-low)] px-3.5 py-2.5">
        <span class="text-[12.5px] font-semibold text-[var(--md-on-surface-muted)]">
          {t.language}
        </span>
        <SegmentedControl
          compact
          ariaLabel={t.language}
          value={lang}
          onchange={onChangeLang}
          options={[
            { value: "en", label: "EN" },
            { value: "zh", label: "中文" },
            { value: "ja", label: "日本語" },
          ]}
        />
      </div>

      <div class="flex flex-col gap-2.5 rounded-[20px] bg-[var(--md-surface-low)] p-3.5">
        <span class="text-[12.5px] font-semibold text-[var(--md-on-surface-muted)]">
          {t.seedColorStyle}
        </span>
        <AccentPicker
          {t}
          {seed}
          {scheme}
          {contrast}
          onSeed={onChangeSeed}
          onScheme={onChangeScheme}
          onContrast={onChangeContrast}
        />
      </div>

      <form onsubmit={handleSave} class="flex flex-col gap-3">
        <label class="flex flex-col gap-1 text-[12.5px]">
          <span class="font-medium text-[var(--md-on-surface-muted)]">{t.apiBaseUrl}</span>
          <input
            bind:value={baseUrl}
            placeholder="http://127.0.0.1:9090"
            class="md-focus rounded-2xl bg-[var(--md-surface-high)] px-3.5 py-2 text-[13.5px]"
          />
        </label>
        <label class="flex flex-col gap-1 text-[12.5px]">
          <span class="font-medium text-[var(--md-on-surface-muted)]">{t.secretOptional}</span>
          <input
            type="password"
            bind:value={secret}
            placeholder="Bearer secret"
            class="md-focus rounded-2xl bg-[var(--md-surface-high)] px-3.5 py-2 text-[13.5px]"
          />
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus-on-primary cursor-pointer rounded-full bg-[var(--md-primary)] px-5 py-2 text-[13.5px] font-semibold text-[var(--md-on-primary)]"
          >
            {saved ? t.saved : t.saveReconnect}
          </button>
          {#if settings.secret}
            <button
              type="button"
              onclick={onSignOut}
              {@attach ripple}
              {@attach elasticPress}
              class="md-state md-focus cursor-pointer rounded-full bg-[var(--md-surface-high)] px-4 py-2 text-[13.5px] font-semibold text-[var(--md-on-surface)]"
            >
              {t.signOut}
            </button>
          {/if}
        </div>
      </form>
    </div>

    <!-- Right column: Core Controls + DNS Query -->
    <div class="flex flex-col gap-4">
      <div class="md-card flex flex-col gap-3.5 p-5">
        <h2 class="inline-flex items-center gap-2 text-[16px] font-bold">
          <SlidersHorizontal class="h-4 w-4 text-[var(--md-on-surface-muted)]" />
          {t.coreControls}
        </h2>

        <div class="md-seg-list">
          <div class="md-seg-item flex items-center justify-between gap-3 bg-[var(--md-surface-low)] px-4 py-3">
            <div>
              <div class="text-[14px] font-bold">{t.closeConnections}</div>
              <div class="text-[12px] text-[var(--md-on-surface-subtle)]">{t.closeConnectionsDesc}</div>
            </div>
            <Switch
              label={t.closeConnections}
              checked={closeConnections}
              onchange={onChangeCloseConnections}
            />
          </div>

          <div class="md-seg-item flex items-center justify-between gap-3 bg-[var(--md-surface-low)] px-4 py-3">
            <div>
              <div class="text-[14px] font-bold">{t.tcpConcurrent}</div>
              <div class="text-[12px] text-[var(--md-on-surface-subtle)]">{t.tcpConcurrentDesc}</div>
            </div>
            <Switch
              label={t.tcpConcurrent}
              checked={Boolean(config?.["tcp-concurrent"])}
              onchange={(next) => onPatchConfig({ "tcp-concurrent": next })}
            />
          </div>

          <div class="md-seg-item flex flex-wrap items-center justify-between gap-3 bg-[var(--md-surface-low)] px-4 py-3">
            <div>
              <div class="text-[14px] font-bold">{t.processMatching}</div>
              <div class="text-[12px] text-[var(--md-on-surface-subtle)]">find-process-mode</div>
            </div>
            <SegmentedControl
              compact
              ariaLabel={t.processMatching}
              value={config?.["find-process-mode"] ?? "strict"}
              onchange={(v: FindProcessMode) => onPatchConfig({ "find-process-mode": v })}
              options={[
                { value: "always", label: t.always },
                { value: "strict", label: t.strict },
                { value: "off", label: t.off },
              ]}
            />
          </div>

          <div class="md-seg-item flex flex-wrap items-center justify-between gap-3 bg-[var(--md-surface-low)] px-4 py-3">
            <div>
              <div class="text-[14px] font-bold">{t.coreLogLevel}</div>
              <div class="text-[12px] text-[var(--md-on-surface-subtle)]">{t.coreLogLevelDesc}</div>
            </div>
            <SegmentedControl
              compact
              ariaLabel={t.coreLogLevel}
              value={logLevel}
              onchange={onChangeLogLevel}
              options={[
                { value: "debug", label: "Debug" },
                { value: "info", label: "Info" },
                { value: "warning", label: "Warn" },
                { value: "error", label: "Error" },
              ]}
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onclick={() => runFlush("dns")}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--md-surface-high)] px-4 py-2 text-[13px] font-semibold"
          >
            <Eraser class="h-3.5 w-3.5" />
            {flushed === "dns" ? t.dnsFlushed : t.flushDns}
          </button>
          <button
            type="button"
            onclick={() => runFlush("fakeip")}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--md-surface-high)] px-4 py-2 text-[13px] font-semibold"
          >
            <Eraser class="h-3.5 w-3.5" />
            {flushed === "fakeip" ? t.fakeIpFlushed : t.flushFakeIp}
          </button>
        </div>
      </div>

      <!-- DNS Query tool -->
      <div class="md-card flex flex-1 flex-col gap-3.5 p-5">
        <h2 class="inline-flex items-center gap-2 text-[16px] font-bold">
          <Globe class="h-4 w-4 text-[var(--md-on-surface-muted)]" />
          {t.dnsLookup}
        </h2>

        <form onsubmit={handleDns} class="flex flex-wrap items-center gap-2">
          <label class="flex min-w-[180px] flex-1 items-center gap-2 rounded-full bg-[var(--md-surface-high)] px-3.5 py-2 text-[13.5px]">
            <Search class="h-3.5 w-3.5 text-[var(--md-on-surface-subtle)]" />
            <input
              bind:value={dnsName}
              placeholder="domain.example"
              class="w-full bg-transparent outline-none"
            />
          </label>
          <SegmentedControl
            compact
            ariaLabel={t.dnsLookup}
            value={dnsType}
            onchange={(v) => (dnsType = v)}
            options={[
              { value: "A", label: "A" },
              { value: "AAAA", label: "AAAA" },
            ]}
          />
          <button
            type="submit"
            disabled={querying}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus-on-primary cursor-pointer rounded-full bg-[var(--md-primary)] px-4 py-2 text-[13.5px] font-semibold text-[var(--md-on-primary)] disabled:opacity-60"
          >
            {querying ? t.querying : t.resolve}
          </button>
        </form>

        <div class="min-h-[76px] flex-1 rounded-2xl bg-[var(--md-surface-low)] p-3.5 font-mono text-[12.5px]">
          {#if dnsErr}
            <div class="text-[var(--md-danger)]">{dnsErr}</div>
          {:else if dnsResult?.Answer?.length}
            <div class="flex flex-col gap-1.5">
              {#each dnsResult.Answer as a, idx (`${idx}-${a.data}`)}
                <div class="flex items-center justify-between gap-3">
                  <span class="truncate font-semibold">{a.data}</span>
                  <span class="tabular shrink-0 text-[var(--md-on-surface-subtle)]">TTL {a.TTL}s</span>
                </div>
              {/each}
            </div>
          {:else if dnsResult}
            <div class="text-[var(--md-on-surface-subtle)]">
              {t.noAnswer} (Status {dnsResult.Status})
            </div>
          {:else}
            <div class="text-[var(--md-on-surface-subtle)]">{t.dnsHint}</div>
          {/if}
        </div>
      </div>
    </div>
  </div>

  <!-- Live Logs -->
  <div class="md-card flex flex-col gap-3 p-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-3">
        <h2 class="text-[16px] font-bold">{t.liveLogs}</h2>
        <SegmentedControl
          compact
          ariaLabel={t.liveLogs}
          value={logFilter}
          onchange={(v) => (logFilter = v)}
          options={[
            { value: "all", label: t.all },
            { value: "info", label: "Info" },
            { value: "warning", label: "Warn" },
            { value: "error", label: "Error" },
          ]}
        />
      </div>
      <button
        type="button"
        onclick={onClearLogs}
        {@attach ripple}
        class="md-state md-focus cursor-pointer rounded-full bg-[var(--md-surface-high)] px-3 py-1.5 text-[12px] font-semibold"
      >
        {t.clear}
      </button>
    </div>

    <div class="max-h-[300px] overflow-auto rounded-2xl bg-[var(--md-surface-low)] p-3 font-mono text-[12px]">
      {#if visibleLogs.length === 0}
        <div class="py-8 text-center text-[var(--md-on-surface-subtle)]">
          {emptyLogMessage}
        </div>
      {:else}
        <div class="flex flex-col gap-1">
          {#each visibleLogs as l (l.id)}
            <div class="flex items-start gap-2">
              <span class="tabular shrink-0 text-[var(--md-on-surface-subtle)]">{l.time}</span>
              <span
                class="shrink-0 rounded px-1.5 text-[10px] font-bold uppercase {l.type === 'error'
                  ? 'bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)]'
                  : l.type === 'warning'
                    ? 'bg-[var(--md-amber)] text-[var(--md-on-amber)]'
                    : 'bg-[var(--md-surface-high)] text-[var(--md-on-surface-muted)]'}"
              >
                {l.type}
              </span>
              <span class="break-all">{l.payload}</span>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</div>
