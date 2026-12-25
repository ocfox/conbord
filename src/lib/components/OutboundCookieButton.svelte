<script lang="ts">
  import {
    Easings,
    MaterialShapes,
    Morph,
    morphToPath,
    roundedPolygonToPath,
  } from "material-shapes-ts";
  import type { Snippet } from "svelte";
  import { untrack } from "svelte";
  import { elasticPress, ripple } from "../actions";

  interface Props {
    running: boolean;
    onclick: () => void;
    title?: string;
    children: Snippet;
  }

  let { running, onclick, title, children }: Props = $props();

  const ACTIVE_PATH = roundedPolygonToPath(
    MaterialShapes.Cookie9Sided,
  ).toSvgPathData();
  const IDLE_PATH = roundedPolygonToPath(MaterialShapes.Circle).toSvgPathData();
  const TO_ACTIVE = new Morph(
    MaterialShapes.Circle,
    MaterialShapes.Cookie9Sided,
  );
  const TO_IDLE = new Morph(MaterialShapes.Cookie9Sided, MaterialShapes.Circle);

  let pathD = $state(untrack(() => (running ? ACTIVE_PATH : IDLE_PATH)));
  let prevRunning: boolean | undefined;

  $effect(() => {
    const target = running;
    if (prevRunning === undefined) {
      prevRunning = target;
      pathD = target ? ACTIVE_PATH : IDLE_PATH;
      return;
    }
    if (prevRunning === target) return;
    prevRunning = target;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pathD = target ? ACTIVE_PATH : IDLE_PATH;
      return;
    }

    const morph = target ? TO_ACTIVE : TO_IDLE;
    const duration = 500;
    let rafId = 0;
    let startTs = 0;

    const tick = (ts: number) => {
      if (!startTs) startTs = ts;
      const t = Math.min(1, (ts - startTs) / duration);
      pathD = morphToPath(morph, Easings.emphasized(t)).toSvgPathData();
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        pathD = target ? ACTIVE_PATH : IDLE_PATH;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  });
</script>

<button
  type="button"
  {onclick}
  {title}
  aria-label={title}
  {@attach ripple}
  {@attach elasticPress}
  class="md-focus-on-primary group relative grid h-[92px] w-[92px] shrink-0 cursor-pointer place-items-center rounded-full border-none bg-transparent text-[var(--md-on-primary)]"
>
  <!-- Separate scale wrapper so hover scale isn't overridden by inline rotate transform -->
  <span
    aria-hidden="true"
    class="pointer-events-none absolute inset-0 transition-transform duration-[var(--md-motion-spatial-fast-dur)] [transition-timing-function:var(--md-motion-spatial-fast)] group-hover:scale-[1.07]"
  >
    <svg
      viewBox="0 0 1 1"
      class="block h-full w-full overflow-visible transition-transform duration-[var(--md-motion-spatial-default-dur)] [transition-timing-function:var(--md-motion-spatial-default)]"
      style:transform={running ? "rotate(28deg)" : "rotate(0deg) scale(0.92)"}
      style:filter="drop-shadow(0 6px 14px color-mix(in oklch, var(--md-primary) 28%, transparent))"
    >
      <path d={pathD} fill="var(--md-primary)" />
    </svg>
  </span>
  <span class="relative z-10 grid place-items-center">
    {@render children()}
  </span>
</button>
