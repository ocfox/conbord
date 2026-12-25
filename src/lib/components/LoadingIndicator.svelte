<script lang="ts">
  import {
    Easings,
    MaterialShapes,
    Morph,
    morphToPath,
    roundedPolygonToPath,
  } from "material-shapes-ts";

  interface Props {
    size?: number;
    contained?: boolean;
    label?: string;
  }

  let { size = 48, contained = false, label = "Loading" }: Props = $props();

  // Official M3 Expressive Loading Indicator sequence: 7 unique shapes morphing in a loop
  const SEQUENCE = [
    MaterialShapes.SoftBurst,
    MaterialShapes.Cookie9Sided,
    MaterialShapes.Pentagon,
    MaterialShapes.Pill,
    MaterialShapes.Sunny,
    MaterialShapes.Cookie4Sided,
    MaterialShapes.Oval,
  ];

  const MORPHS = SEQUENCE.map(
    (shape, i) => new Morph(shape, SEQUENCE[(i + 1) % SEQUENCE.length]),
  );
  const DEFAULT_PATH = roundedPolygonToPath(SEQUENCE[0]).toSvgPathData();
  const STEP_MS = 650;

  let pathD = $state(DEFAULT_PATH);
  let rotation = $state(0);

  $effect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      pathD = DEFAULT_PATH;
      rotation = 0;
      return;
    }

    let rafId = 0;
    let startTs = 0;

    const tick = (ts: number) => {
      if (!startTs) startTs = ts;
      const total = ts - startTs;
      const cyclePos = total / STEP_MS;
      const idx = Math.floor(cyclePos) % MORPHS.length;
      const rawT = cyclePos - Math.floor(cyclePos);
      // Morph smoothly during the first 78% of each step with emphasized easing
      const morphT = Easings.emphasized(Math.min(1, rawT / 0.78));
      pathD = morphToPath(MORPHS[idx], morphT).toSvgPathData();
      // Continuous slow global rotation + slight per-step snap boost
      rotation = (cyclePos * 90 + morphT * 30) % 360;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  });

  // Official ratio: 38dp active indicator inside 48dp container
  const activeSize = $derived(Math.round(size * (38 / 48)));
</script>

<span
  role="status"
  aria-label={label}
  style:width="{size}px"
  style:height="{size}px"
  class="inline-grid shrink-0 place-items-center rounded-full {contained
    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] shadow-[var(--md-card-shadow)]'
    : 'text-[var(--md-primary)]'}"
>
  <svg
    viewBox="0 0 1 1"
    aria-hidden="true"
    style:width="{activeSize}px"
    style:height="{activeSize}px"
    style:transform="rotate({rotation.toFixed(1)}deg)"
    class="block overflow-visible"
  >
    <path d={pathD} fill="currentColor" />
  </svg>
</span>
