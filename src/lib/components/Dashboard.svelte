<script lang="ts">
  import {
    Activity,
    ArrowDown,
    ArrowUp,
    Check,
    ChevronRight,
    Cpu,
    Filter,
    Globe,
    Laptop,
    Layers,
    Pause,
    Play,
    RefreshCw,
    ShieldCheck,
    SlidersHorizontal,
    Wifi,
  } from "@lucide/svelte";
  import {
    type ConcordConfig,
    type ConnectionItem,
    type ExitInfo,
    type LogSample,
    type OutboundMode,
    type ProxyEntry,
    delayTone,
    displayProcessName,
    formatBytes,
    formatRateParts,
    getLatestDelay,
    inferRegion,
    resolveActiveExit,
  } from "../api";
  import { type Dict, type Lang } from "../i18n";
  import { ALL_SERVICES, type ServiceId, serviceLabel } from "../services";
  import { elasticPress, ripple } from "../actions";
  import ConnectedButtonGroup from "./ConnectedButtonGroup.svelte";
  import CookieBackdrop from "./CookieBackdrop.svelte";
  import OutboundCookieButton from "./OutboundCookieButton.svelte";
  import RegionBadge from "./RegionBadge.svelte";
  import SegmentedControl from "./SegmentedControl.svelte";
  import ServiceIcon from "./ServiceIcon.svelte";
  import Sparkline from "./Sparkline.svelte";
  import Switch from "./Switch.svelte";

  interface Props {
    t: Dict;
    lang: Lang;
    connected: boolean;
    coreName: string;
    version: string;
    config: ConcordConfig | null;
    proxies: Record<string, ProxyEntry>;
    exitInfo: ExitInfo | null;
    exitLoading: boolean;
    onRefreshExit: () => void;
    upHistory: number[];
    downHistory: number[];
    upPeak: number;
    downPeak: number;
    upTotal: number;
    downTotal: number;
    memBytes: number;
    memPeak: number;
    connections: ConnectionItem[];
    closedConnections: ConnectionItem[];
    logs: LogSample[];
    paused: boolean;
    onTogglePause: () => void;
    onChangeMode: (mode: OutboundMode) => void;
    onPatchConfig: (patch: Partial<ConcordConfig>) => void;
    onNavigate: (page: "proxies" | "connections" | "rules" | "tools") => void;
    onInspectConnection: (item: ConnectionItem, isLive: boolean) => void;
    enabledServices: ServiceId[];
    onToggleService: (id: ServiceId) => void;
    serviceDelays: Record<string, { delay: number; via: string } | null>;
    onTestServices: () => void;
  }

  let {
    t,
    lang,
    connected,
    coreName,
    version,
    config,
    proxies,
    exitInfo,
    exitLoading,
    onRefreshExit,
    upHistory,
    downHistory,
    upPeak,
    downPeak,
    upTotal,
    downTotal,
    memBytes,
    memPeak,
    connections,
    closedConnections,
    logs,
    paused,
    onTogglePause,
    onChangeMode,
    onPatchConfig,
    onNavigate,
    onInspectConnection,
    enabledServices,
    onToggleService,
    serviceDelays,
    onTestServices,
  }: Props = $props();

  type FeedTab = "live" | "closed" | "logs";
  let feedTab = $state<FeedTab>("live");
  let svcPickerOpen = $state(false);
  let svcPickerEl: HTMLDivElement | undefined = $state();

  const shownServices = $derived(
    enabledServices
      .map((id) => ALL_SERVICES.find((s) => s.id === id))
      .filter((s): s is (typeof ALL_SERVICES)[number] => Boolean(s)),
  );

  $effect(() => {
    if (!svcPickerOpen) return;
    const onDown = (e: PointerEvent) => {
      if (svcPickerEl && !svcPickerEl.contains(e.target as Node)) svcPickerOpen = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") svcPickerOpen = false;
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  });

  const upNow = $derived(upHistory[upHistory.length - 1] ?? 0);
  const downNow = $derived(downHistory[downHistory.length - 1] ?? 0);
  const upRate = $derived(formatRateParts(upNow));
  const downRate = $derived(formatRateParts(downNow));
  const upPeakRate = $derived(formatRateParts(upPeak));
  const downPeakRate = $derived(formatRateParts(downPeak));

  const groups = $derived.by(() => {
    const order = ["Proxy", "Auto", "AI", "Attribution", "Spotify", "CN"];
    return Object.values(proxies)
      .filter((p) =>
        ["Selector", "URLTest", "Fallback", "LoadBalance", "Smart"].includes(p.type),
      )
      .filter((p) => p.name !== "GLOBAL" && !p.hidden)
      .sort((a, b) => {
        const ia = order.indexOf(a.name);
        const ib = order.indexOf(b.name);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.name.localeCompare(b.name);
      });
  });

  const activeLeaf = $derived(resolveActiveExit(config?.mode, proxies));

  const badgeCode = $derived(
    exitInfo?.countryCode || inferRegion(activeLeaf).code,
  );
  const activeDelay = $derived(getLatestDelay(proxies[activeLeaf]));
  const ipTypeLabel = $derived(
    exitInfo?.ipType === "hosting"
      ? t.ipHosting
      : exitInfo?.ipType === "residential"
        ? t.ipResidential
        : exitInfo?.ipType === "mobile"
          ? t.ipMobile
          : null,
  );
  const qualityLabel = $derived(
    exitInfo?.qualityLevel === "good"
      ? t.ipQualityGood
      : exitInfo?.qualityLevel === "normal"
        ? t.ipQualityNormal
        : exitInfo?.qualityLevel === "risky"
          ? t.ipQualityRisky
          : null,
  );

  const memMb = $derived(memBytes / (1024 * 1024));
  const memPeakMb = $derived(Math.max(memPeak / (1024 * 1024), memMb, 1));
  const memFraction = $derived(Math.min(1, memMb / Math.max(128, memPeakMb * 1.4)));

  const feedRows = $derived((feedTab === "live" ? connections : closedConnections).slice(0, 6));
</script>

{#snippet modeRuleIcon()}
  <Layers class="h-4 w-4 shrink-0" />
{/snippet}
{#snippet modeGlobalIcon()}
  <Globe class="h-4 w-4 shrink-0" />
{/snippet}
{#snippet modeDirectIcon()}
  <Wifi class="h-4 w-4 shrink-0" />
{/snippet}

<div class="md-page-enter flex flex-col gap-4 pb-6">
  <!-- Row 1: Status hero (FlClash-style IP / type / org + protocol & delay) + Upload + Download -->
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
    <div class="md-card relative min-h-[196px] overflow-hidden md:col-span-2 xl:col-span-6">
      <CookieBackdrop running={connected && !paused} />

      <div class="relative z-10 flex h-full items-center justify-between gap-4 px-[22px] py-[20px]">
        <div class="min-w-0 flex-1">
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--md-on-surface-muted)]">
              <Activity class="h-[17px] w-[17px]" />
              {t.status}
            </span>
            <span
              class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold {connected
                ? paused
                  ? 'bg-[var(--md-amber)] text-[var(--md-on-amber)]'
                  : 'bg-[var(--md-mint)] text-[var(--md-on-mint)]'
                : 'bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)]'}"
            >
              <span
                class="h-1.5 w-1.5 rounded-full {connected
                  ? paused
                    ? 'bg-[var(--md-on-amber)]'
                    : 'bg-[var(--md-on-mint)]'
                  : 'bg-[var(--md-on-danger-container)]'}"
              ></span>
              {connected ? (paused ? t.paused : t.running) : t.statusOffline}
            </span>
          </div>

          <div class="flex items-center gap-3.5">
            <div class="relative grid h-12 w-12 shrink-0 place-items-center">
              <button
                type="button"
                onclick={onRefreshExit}
                disabled={exitLoading}
                {@attach ripple}
                {@attach elasticPress}
                title={t.refreshExitIp}
                aria-label={t.refreshExitIp}
                class="md-state md-focus relative grid h-12 w-12 cursor-pointer place-items-center rounded-full disabled:cursor-default"
              >
                <RegionBadge code={badgeCode} size="md" />
              </button>
              <svg
                viewBox="0 0 60 60"
                aria-hidden="true"
                class="pointer-events-none absolute -inset-1.5 h-[60px] w-[60px] transition-opacity duration-200 {exitLoading
                  ? 'opacity-100'
                  : 'opacity-0'}"
              >
                <circle
                  cx="30"
                  cy="30"
                  r="28"
                  fill="none"
                  stroke="var(--md-primary)"
                  stroke-opacity="0.2"
                  stroke-width="4"
                />
                <g class="md-arc-spin">
                  <circle
                    cx="30"
                    cy="30"
                    r="28"
                    pathLength="100"
                    fill="none"
                    stroke="var(--md-primary)"
                    stroke-width="4"
                    stroke-linecap="round"
                    class="md-arc-sweep"
                  />
                </g>
              </svg>
            </div>
            <div class="min-w-0">
              <div class="tabular truncate text-[28px] leading-[34px] font-bold tracking-[-0.02em]">
                {exitInfo?.ip || activeLeaf}
              </div>
              <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[12px]">
                {#if ipTypeLabel}
                  <span
                    class="rounded-full px-2.5 py-0.5 font-semibold {exitInfo?.ipType === 'hosting'
                      ? 'bg-[var(--md-surface-high)] text-[var(--md-on-surface-muted)]'
                      : 'bg-[var(--md-mint)]/85 text-[var(--md-on-mint)]'}"
                  >
                    {ipTypeLabel}
                  </span>
                {/if}
                {#if qualityLabel}
                  <span
                    title={exitInfo?.qualityScore !== undefined ? `${exitInfo.qualityScore} / 100` : undefined}
                    class="rounded-full px-2.5 py-0.5 font-semibold {exitInfo?.qualityLevel === 'good'
                      ? 'bg-[var(--md-mint)] text-[var(--md-on-mint)]'
                      : exitInfo?.qualityLevel === 'normal'
                        ? 'bg-[var(--md-amber)] text-[var(--md-on-amber)]'
                        : 'bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)]'}"
                  >
                    {qualityLabel}
                  </span>
                {/if}
                <span class="rounded-full bg-[var(--md-surface-high)] px-2.5 py-0.5 font-medium text-[var(--md-on-surface-muted)]">
                  {proxies[activeLeaf]?.type ?? "Outbound"}
                </span>
                {#if activeDelay !== null}
                  <span
                    class="tabular rounded-full px-2.5 py-0.5 font-semibold {delayTone(activeDelay) === 'good'
                      ? 'bg-[var(--md-mint)] text-[var(--md-on-mint)]'
                      : delayTone(activeDelay) === 'warn'
                        ? 'bg-[var(--md-amber)] text-[var(--md-on-amber)]'
                        : 'bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)]'}"
                  >
                    {activeDelay > 0 ? `${activeDelay} ms` : t.timeout}
                  </span>
                {/if}
              </div>
            </div>
          </div>

          <div class="mt-5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-6 gap-y-2 text-[13px]">
            <div>
              <div class="text-[11.5px] text-[var(--md-on-surface-subtle)]">{t.asn}</div>
              <div class="tabular mt-0.5 font-bold">{exitInfo?.asn || "—"}</div>
            </div>
            <div class="min-w-0">
              <div class="text-[11.5px] text-[var(--md-on-surface-subtle)]">
                {exitInfo?.org ? t.organization : t.core}
              </div>
              <div
                class="mt-0.5 truncate font-bold"
                title={exitInfo?.org || `${coreName || "core"} ${version || "—"}`}
              >
                {exitInfo?.org || `${coreName || "core"} ${version || "—"}`}
              </div>
            </div>
            <div>
              <div class="text-[11.5px] text-[var(--md-on-surface-subtle)]">{t.activeFlows}</div>
              <div class="tabular mt-0.5 font-bold">{connections.length}</div>
            </div>
          </div>
        </div>

        <OutboundCookieButton
          running={connected && !paused}
          onclick={onTogglePause}
          title={paused ? t.resumeStreams : t.pauseStreams}
        >
          {#if paused}
            <Play class="h-8 w-8 fill-current" />
          {:else}
            <Pause class="h-8 w-8 fill-current" />
          {/if}
        </OutboundCookieButton>
      </div>
    </div>

    <!-- Upload card -->
    <div class="md-card relative min-h-[196px] overflow-hidden xl:col-span-3">
      <div class="relative z-10 flex flex-col px-[22px] pt-[20px]">
        <div class="flex items-center justify-between gap-2 text-[13px]">
          <span class="inline-flex items-center gap-1.5 font-semibold text-[var(--md-on-surface-muted)]">
            <ArrowUp class="h-[16px] w-[16px]" />
            {t.upload}
          </span>
          <span class="tabular text-[12px] text-[var(--md-on-surface-subtle)]">
            {t.peak} {upPeakRate.value} {upPeakRate.unit}
          </span>
        </div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="tabular text-[40px] leading-[44px] font-bold tracking-[-0.03em]">
            {upRate.value}
          </span>
          <span class="text-[15px] font-medium text-[var(--md-on-surface-muted)]">
            {upRate.unit}
          </span>
        </div>
        <div class="tabular mt-1.5 text-[12px] text-[var(--md-on-surface-subtle)]">
          {t.total} {formatBytes(upTotal)}
        </div>
      </div>
      <div class="pointer-events-none absolute inset-x-[-2px] bottom-[-3px] h-[88px]">
        <Sparkline data={upHistory} stroke="var(--md-series-2)" id="conbord-up-grad" />
      </div>
    </div>

    <!-- Download card -->
    <div class="md-card relative min-h-[196px] overflow-hidden xl:col-span-3">
      <div class="relative z-10 flex flex-col px-[22px] pt-[20px]">
        <div class="flex items-center justify-between gap-2 text-[13px]">
          <span class="inline-flex items-center gap-1.5 font-semibold text-[var(--md-on-surface-muted)]">
            <ArrowDown class="h-[16px] w-[16px]" />
            {t.download}
          </span>
          <span class="tabular text-[12px] text-[var(--md-on-surface-subtle)]">
            {t.peak} {downPeakRate.value} {downPeakRate.unit}
          </span>
        </div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="tabular text-[40px] leading-[44px] font-bold tracking-[-0.03em]">
            {downRate.value}
          </span>
          <span class="text-[15px] font-medium text-[var(--md-on-surface-muted)]">
            {downRate.unit}
          </span>
        </div>
        <div class="tabular mt-1.5 text-[12px] text-[var(--md-on-surface-subtle)]">
          {t.total} {formatBytes(downTotal)}
        </div>
      </div>
      <div class="pointer-events-none absolute inset-x-[-2px] bottom-[-3px] h-[88px]">
        <Sparkline data={downHistory} stroke="var(--md-primary)" id="conbord-down-grad" />
      </div>
    </div>
  </div>

  <!-- Row 2: Connected Outbound mode bar + Allow LAN + IPv6 -->
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
    <div class="md-card flex min-h-[66px] items-center gap-3 p-[8px] md:col-span-2 xl:col-span-6">
      <span class="inline-flex shrink-0 items-center gap-2 pl-[14px] text-[13.5px] font-semibold text-[var(--md-on-surface-muted)]">
        <Filter class="h-[17px] w-[17px]" />
        {t.outboundMode}
      </span>
      <ConnectedButtonGroup
        ariaLabel={t.outboundMode}
        value={config?.mode ?? "rule"}
        onchange={onChangeMode}
        options={[
          { value: "rule", label: t.modeRule, icon: modeRuleIcon },
          { value: "global", label: t.modeGlobal, icon: modeGlobalIcon },
          { value: "direct", label: t.modeDirect, icon: modeDirectIcon },
        ]}
      />
    </div>

    <div class="md-card flex h-[66px] items-center justify-between px-[22px] xl:col-span-3">
      <div>
        <div class="text-[15px] font-bold">{t.allowLan}</div>
        <div class="text-[12px] text-[var(--md-on-surface-subtle)]">
          {t.mixedPort} :{config?.["mixed-port"] || 7890}
        </div>
      </div>
      <Switch
        label={t.allowLan}
        checked={Boolean(config?.["allow-lan"])}
        onchange={(next) => onPatchConfig({ "allow-lan": next })}
      />
    </div>

    <div class="md-card flex h-[66px] items-center justify-between px-[22px] xl:col-span-3">
      <div>
        <div class="text-[15px] font-bold">{t.ipv6}</div>
        <div class="text-[12px] text-[var(--md-on-surface-subtle)]">
          TPROXY :{config?.["tproxy-port"] || 7895}
        </div>
      </div>
      <Switch
        label={t.ipv6}
        checked={Boolean(config?.ipv6)}
        onchange={(next) => onPatchConfig({ ipv6: next })}
      />
    </div>
  </div>

  <!-- Row 3: Controller (3) + Service status (6, 3x2 grid) + Memory info (3) -->
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
    <div class="md-card flex flex-col justify-between px-[22px] py-[20px] xl:col-span-3">
      <div class="flex items-center justify-between">
        <span class="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--md-on-surface-muted)]">
          <Laptop class="h-[17px] w-[17px]" />
          {t.controller}
        </span>
      </div>
      <div class="tabular mt-3 truncate text-[22px] leading-[28px] font-bold tracking-[-0.02em]">
        {coreName || "core"} {version || "—"}
      </div>
      <div class="mt-3 flex items-center justify-between rounded-[20px] bg-[var(--md-surface-low)] px-3.5 py-2.5 text-[12.5px]">
        <div>
          <div class="font-bold">{t.tproxyMode}</div>
          <div class="text-[11.5px] text-[var(--md-on-surface-subtle)]">
            mark {config?.["routing-mark"] ?? 255}
          </div>
        </div>
        <span
          class="h-2.5 w-2.5 rounded-full {connected ? 'bg-[var(--md-mint)]' : 'bg-[var(--md-danger)]'}"
        ></span>
      </div>
    </div>

    <div class="md-card relative flex flex-col justify-between px-[22px] py-[20px] md:col-span-2 xl:col-span-6">
      <div class="flex items-center justify-between">
        <span class="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--md-on-surface-muted)]">
          <ShieldCheck class="h-[17px] w-[17px]" />
          {t.serviceStatus}
        </span>
        <div class="flex items-center gap-0.5">
          <div bind:this={svcPickerEl} class="relative">
            <button
              type="button"
              onclick={() => (svcPickerOpen = !svcPickerOpen)}
              {@attach ripple}
              {@attach elasticPress}
              class="md-state md-focus grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[var(--md-on-surface-muted)]"
              title={t.chooseServices}
            >
              <SlidersHorizontal class="h-3.5 w-3.5" />
            </button>
            {#if svcPickerOpen}
              <div class="md-modal-enter absolute top-9 right-0 z-30 max-h-[360px] w-[288px] overflow-y-auto rounded-[20px] bg-[var(--md-surface)] p-3 shadow-[var(--md-modal-shadow)]">
                <div class="mb-2 px-1 text-[12px] font-bold text-[var(--md-on-surface-muted)]">
                  {t.chooseServices}
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                  {#each ALL_SERVICES as svc (svc.id)}
                    {const selected = $derived(enabledServices.includes(svc.id))}
                    {const lbl = $derived(serviceLabel(svc, lang))}
                    <button
                      type="button"
                      onclick={() => onToggleService(svc.id)}
                      class="md-state md-focus flex cursor-pointer items-center justify-between gap-1.5 rounded-[12px] px-2.5 py-1.5 text-[12px] font-semibold {selected
                        ? 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
                        : 'bg-[var(--md-surface-low)] text-[var(--md-on-surface-muted)]'}"
                    >
                      <span class="flex min-w-0 items-center gap-1.5">
                        <ServiceIcon svg={svc.svg} label={lbl} color={svc.color} size="sm" />
                        <span class="truncate">{lbl}</span>
                      </span>
                      {#if selected}
                        <Check class="h-3 w-3 shrink-0" strokeWidth={2.8} />
                      {/if}
                    </button>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
          <button
            type="button"
            onclick={onTestServices}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[var(--md-on-surface-muted)]"
            title={t.probeServices}
          >
            <RefreshCw class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {#each shownServices as svc (svc.id)}
          {const res = $derived(serviceDelays[svc.id])}
          {const d = $derived(res?.delay ?? null)}
          {const lbl = $derived(serviceLabel(svc, lang))}
          <div
            class="flex items-center justify-between gap-2 rounded-[16px] bg-[var(--md-surface-low)] px-3 py-2.5"
            title={res?.via ? `${lbl} (${res.via})` : lbl}
          >
            <div class="flex min-w-0 items-center gap-2">
              <span class="relative grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--md-surface-high)]">
                <ServiceIcon svg={svc.svg} label={lbl} color={svc.color} />
                <span
                  class="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--md-surface-low)] {d && d > 0
                    ? 'bg-[var(--md-mint)]'
                    : d === 0
                      ? 'bg-[var(--md-danger)]'
                      : 'bg-[var(--md-on-surface-subtle)]'}"
                ></span>
              </span>
              <span class="truncate text-[12.5px] font-semibold">{lbl}</span>
            </div>
            <span class="tabular shrink-0 text-[12px] font-bold text-[var(--md-on-surface-muted)]">
              {d === null ? "—" : d > 0 ? `${d} ms` : t.fail}
            </span>
          </div>
        {/each}
      </div>
    </div>

    <div class="md-card flex flex-col justify-between px-[22px] py-[20px] xl:col-span-3">
      <div class="flex items-center justify-between">
        <span class="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--md-on-surface-muted)]">
          <Cpu class="h-[17px] w-[17px]" />
          {t.memoryInfo}
        </span>
        <button
          type="button"
          onclick={() => onNavigate("tools")}
          class="md-state md-focus grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[var(--md-on-surface-muted)]"
        >
          <ChevronRight class="h-4 w-4" />
        </button>
      </div>
      <div class="mt-3 flex items-baseline gap-1.5">
        <span class="tabular text-[28px] leading-[34px] font-bold tracking-[-0.02em]">
          {memMb.toFixed(1)}
        </span>
        <span class="text-[13px] font-medium text-[var(--md-on-surface-muted)]">MB</span>
      </div>
      <div class="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--md-surface-high)]">
        <div
          class="h-full rounded-full bg-[var(--md-primary)] transition-[width] duration-300"
          style:width="{Math.max(8, memFraction * 100)}%"
        ></div>
      </div>
      <div class="mt-3 flex flex-col gap-1 text-[12px]">
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-1.5 text-[var(--md-on-surface-muted)]">
            <span class="h-2 w-2 rounded-full bg-[var(--md-primary)]"></span>
            {t.coreRss}
          </span>
          <span class="tabular font-bold">{memMb.toFixed(1)} MB</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-1.5 text-[var(--md-on-surface-muted)]">
            <span class="h-2 w-2 rounded-full bg-[var(--md-series-2)]"></span>
            {t.sessionPeak}
          </span>
          <span class="tabular font-bold">
            {memPeak > 0 ? `${(memPeak / (1024 * 1024)).toFixed(1)} MB` : "—"}
          </span>
        </div>
      </div>
    </div>
  </div>

  <!-- Row 4: Live connections feed + Proxy groups -->
  <div class="grid grid-cols-1 gap-4 xl:grid-cols-12">
    <div class="md-card flex max-h-[340px] flex-col overflow-hidden p-[14px] xl:col-span-8">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          compact
          ariaLabel={t.navConnections}
          value={feedTab}
          onchange={(v) => (feedTab = v)}
          options={[
            { value: "live", label: `${connections.length} ${t.navConnections}` },
            { value: "closed", label: `${closedConnections.length} ${t.recent}` },
            { value: "logs", label: `${logs.length} ${t.logs}` },
          ]}
        />
        <button
          type="button"
          onclick={() => onNavigate("connections")}
          class="md-state md-focus mr-1 inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-semibold text-[var(--md-on-surface-muted)]"
        >
          {t.viewAll}
          <ChevronRight class="h-3.5 w-3.5" />
        </button>
      </div>

      {#if feedTab === "logs"}
        <div class="md-fade-bottom flex-1 overflow-auto px-2 pb-4 font-mono text-[12px]">
          {#if logs.length === 0}
            <div class="grid h-40 place-items-center text-[var(--md-on-surface-subtle)]">
              {t.noLogsYet}
            </div>
          {:else}
            <div class="flex flex-col gap-1">
              {#each logs.slice(0, 14) as l (l.id)}
                <div class="flex items-start gap-2 rounded-xl bg-[var(--md-surface-low)] px-3 py-1.5">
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
      {:else}
        <div class="md-fade-bottom flex-1 overflow-x-auto px-1 pb-4">
          <table class="w-full min-w-[540px] border-collapse text-left text-[13px]">
            <thead>
              <tr class="text-[11.5px] font-medium text-[var(--md-on-surface-subtle)]">
                <th class="pb-2 pl-2 font-medium">{t.source}</th>
                <th class="pb-2 font-medium">{t.target}</th>
                <th class="pb-2 font-medium">{t.exit}</th>
                <th class="pb-2 text-right font-medium">{t.download}</th>
                <th class="pb-2 pr-2 text-right font-medium">{t.upload}</th>
              </tr>
            </thead>
            <tbody>
              {#each feedRows as c (c.id)}
                {const exit = $derived(c.chains[0] ?? "DIRECT")}
                {const target = $derived(c.metadata.host || c.metadata.sniffHost || c.metadata.destinationIP)}
                {const reg = $derived(inferRegion(exit))}
                {const proc = $derived(displayProcessName(c.metadata.process) || c.metadata.sourceIP)}
                <tr
                  onclick={() => onInspectConnection(c, feedTab === "live")}
                  class="md-row-hover cursor-pointer border-t border-[var(--md-outline-variant)] transition-colors duration-[var(--md-motion-effects-fast-dur)]"
                >
                  <td class="py-2 pr-3 pl-2" title={c.metadata.processPath || c.metadata.process || undefined}>
                    <div class="flex items-center gap-2">
                      <span class="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[var(--md-surface-high)] text-[10.5px] font-bold text-[var(--md-on-surface-muted)]">
                        {proc.slice(0, 1).toUpperCase()}
                      </span>
                      <span class="max-w-[120px] truncate font-medium">{proc}</span>
                    </div>
                  </td>
                  <td class="max-w-[210px] truncate py-2 pr-3 text-[var(--md-on-surface-muted)]">
                    {target}:{c.metadata.destinationPort}
                  </td>
                  <td class="py-2 pr-3">
                    <span class="inline-flex items-center gap-1.5 text-[12.5px] font-medium">
                      <span class="rounded bg-[var(--md-surface-high)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--md-on-surface-muted)]">
                        {reg.code}
                      </span>
                      <span class="max-w-[100px] truncate">{exit}</span>
                    </span>
                  </td>
                  <td class="tabular py-2 pr-3 text-right font-medium">{formatBytes(c.download)}</td>
                  <td class="tabular py-2 pr-2 text-right font-medium">
                    {formatBytes(c.upload)}
                  </td>
                </tr>
              {:else}
                <tr>
                  <td colspan="5" class="py-10 text-center text-[var(--md-on-surface-subtle)]">
                    {t.noActiveConns}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>

    <div class="md-card flex max-h-[340px] flex-col overflow-hidden p-[22px] xl:col-span-4">
      <div class="mb-3 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Layers class="h-[17px] w-[17px] text-[var(--md-on-surface-muted)]" />
          <span class="text-[13.5px] font-semibold">{t.proxyGroup}</span>
          <span class="tabular rounded-full bg-[var(--md-surface-high)] px-2 py-0.5 text-[11.5px] font-bold text-[var(--md-on-surface-muted)]">
            {groups.length}
          </span>
        </div>
        <button
          type="button"
          onclick={() => onNavigate("proxies")}
          class="md-state md-focus grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[var(--md-on-surface-muted)]"
        >
          <ChevronRight class="h-4 w-4" />
        </button>
      </div>

      <div class="md-seg-list flex-1 overflow-y-auto pr-0.5">
        {#each groups as g (g.name)}
          {const exit = $derived(g.now ?? "—")}
          {const reg = $derived(inferRegion(exit))}
          <button
            type="button"
            onclick={() => onNavigate("proxies")}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus md-seg-item flex shrink-0 cursor-pointer items-center gap-2.5 bg-[var(--md-surface-low)] px-3 py-2.5 text-left"
          >
            <RegionBadge code={g.name.slice(0, 1).toUpperCase()} size="sm" />
            <div class="min-w-0 flex-1">
              <div class="truncate text-[13.5px] font-bold leading-tight">{g.name}</div>
              <div class="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[var(--md-on-surface-muted)]">
                <span class="rounded bg-[var(--md-surface-high)] px-1 py-0 text-[10px] font-bold">
                  {reg.code}
                </span>
                <span class="truncate">{exit}</span>
              </div>
            </div>
          </button>
        {/each}
      </div>
    </div>
  </div>
</div>
