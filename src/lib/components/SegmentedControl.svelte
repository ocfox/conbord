<script lang="ts" generics="T extends string">
  import type { Snippet } from "svelte";
  import { ripple } from "../actions";

  interface Option {
    value: T;
    label: string;
    icon?: Snippet;
  }

  interface Props {
    options: Option[];
    value: T;
    onchange: (next: T) => void;
    compact?: boolean;
    fullWidth?: boolean;
    iconOnly?: boolean;
    ariaLabel?: string;
  }

  let {
    options,
    value,
    onchange,
    compact = false,
    fullWidth = false,
    iconOnly = false,
    ariaLabel,
  }: Props = $props();

  let containerEl: HTMLDivElement | undefined = $state();
  const btnEls: Record<string, HTMLButtonElement | undefined> = $state({});

  const SLIDE_K = 240.25;
  const SLIDE_C = 26.35;
  const STRETCH_GAIN = 1.1e-4;

  let curLeft = $state(0);
  let curWidth = $state(0);
  let stretchX = $state(1);
  let ready = $state(false);

  let targetLeft = 0;
  let targetWidth = 0;
  let velLeft = 0;
  let velWidth = 0;
  let rafId = 0;
  let lastTs = 0;

  function prefersReducedMotion(): boolean {
    return (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function step(ts: number) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const steps = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / steps;
    for (let i = 0; i < steps; i += 1) {
      velLeft += (SLIDE_K * (targetLeft - curLeft) - SLIDE_C * velLeft) * h;
      curLeft += velLeft * h;
      velWidth += (SLIDE_K * (targetWidth - curWidth) - SLIDE_C * velWidth) * h;
      curWidth += velWidth * h;
    }
    const speed = Math.abs(velLeft);
    stretchX = Math.min(1.14, 1 + STRETCH_GAIN * speed);

    const done =
      Math.abs(targetLeft - curLeft) < 0.08 &&
      Math.abs(velLeft) < 0.5 &&
      Math.abs(targetWidth - curWidth) < 0.08 &&
      Math.abs(velWidth) < 0.5;
    if (done) {
      curLeft = targetLeft;
      curWidth = targetWidth;
      velLeft = 0;
      velWidth = 0;
      stretchX = 1;
      rafId = 0;
      lastTs = 0;
      return;
    }
    rafId = requestAnimationFrame(step);
  }

  function measure(instant = false) {
    const el = btnEls[value];
    if (!el) return;
    targetLeft = el.offsetLeft;
    targetWidth = el.offsetWidth;
    if (!ready || instant || prefersReducedMotion()) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      curLeft = targetLeft;
      curWidth = targetWidth;
      velLeft = 0;
      velWidth = 0;
      stretchX = 1;
      ready = true;
      return;
    }
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(step);
    }
  }

  function onKeydown(e: KeyboardEvent, idx: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const nextIdx = (idx + delta + options.length) % options.length;
    const nextOpt = options[nextIdx];
    onchange(nextOpt.value);
    btnEls[nextOpt.value]?.focus();
  }

  const labelKey = $derived(options.map((o) => `${o.value}:${o.label}`).join("|"));

  $effect(() => {
    void value;
    void labelKey;
    void fullWidth;
    measure(false);
  });

  $effect(() => {
    if (!containerEl) return;
    const ro = new ResizeObserver(() => measure(true));
    ro.observe(containerEl);
    for (const opt of options) {
      const btn = btnEls[opt.value];
      if (btn) ro.observe(btn);
    }
    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };
  });

  const stretchY = $derived(1 / Math.sqrt(stretchX));
</script>

<div
  bind:this={containerEl}
  role="radiogroup"
  aria-label={ariaLabel}
  class="relative items-center rounded-full bg-[var(--md-surface-low)] p-1 transition-colors duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)] {fullWidth
    ? 'flex w-full'
    : 'inline-flex'} {compact ? 'gap-0.5' : 'gap-1'}"
>
  <span
    aria-hidden="true"
    class="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[var(--md-primary)] transition-[background-color,box-shadow] duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)]"
    style:width="{curWidth}px"
    style:opacity={ready ? 1 : 0}
    style:transform="translate3d({curLeft}px, 0, 0) scale({stretchX}, {stretchY})"
    style:box-shadow="0 2px 10px color-mix(in oklch, var(--md-primary) 26%, transparent)"
  ></span>

  {#each options as opt, idx (opt.value)}
    {const active = $derived(opt.value === value)}
    <button
      bind:this={btnEls[opt.value]}
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={iconOnly ? opt.label : undefined}
      title={iconOnly ? opt.label : undefined}
      tabindex={active ? 0 : -1}
      onclick={() => onchange(opt.value)}
      onkeydown={(e) => onKeydown(e, idx)}
      {@attach ripple}
      class="md-state relative z-10 inline-flex h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-center font-semibold whitespace-nowrap transition-colors duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)] {iconOnly
        ? 'w-[34px] p-0'
        : fullWidth
          ? 'min-w-0 flex-1'
          : 'min-w-[50px]'} {iconOnly
        ? ''
        : compact
          ? 'px-3 text-[12px]'
          : 'px-4 text-[13px]'} {active
        ? ready
          ? 'md-focus-on-primary text-[var(--md-on-primary)]'
          : 'md-focus-on-primary bg-[var(--md-primary)] text-[var(--md-on-primary)] shadow-[0_2px_10px_color-mix(in_oklch,var(--md-primary)_26%,transparent)]'
        : 'md-focus text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)]'}"
    >
      {#if opt.icon}
        {@render opt.icon()}
      {/if}
      {#if !iconOnly}
        <span class="leading-none">{opt.label}</span>
      {/if}
    </button>
  {/each}
</div>
