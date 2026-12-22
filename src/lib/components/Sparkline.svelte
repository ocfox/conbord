<script lang="ts">
  import { buildSparkline } from "../md3";

  interface Props {
    data: number[];
    stroke: string;
    id: string;
    minScale?: number;
  }

  let { data, stroke, id, minScale = 8192 }: Props = $props();
  const shape = $derived(buildSparkline(data, minScale));
</script>

<svg viewBox="0 0 240 88" preserveAspectRatio="none" class="h-full w-full overflow-visible">
  <defs>
    <linearGradient {id} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color={stroke} stop-opacity="0.22" />
      <stop offset="100%" stop-color={stroke} stop-opacity="0.01" />
    </linearGradient>
  </defs>
  <path d={shape.area} fill="url(#{id})" />
  <path
    d={shape.line}
    fill="none"
    {stroke}
    stroke-width="2.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    vector-effect="non-scaling-stroke"
  />
</svg>
