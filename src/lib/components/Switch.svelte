<script lang="ts">
  interface Props {
    checked: boolean;
    onchange: (next: boolean) => void;
    disabled?: boolean;
    label?: string;
  }

  let { checked, onchange, disabled = false, label }: Props = $props();
  let pressed = $state(false);
  let flipping = $state(false);
  let flipTimer: number | undefined;

  $effect(() => {
    return () => {
      if (flipTimer !== undefined) window.clearTimeout(flipTimer);
    };
  });

  function toggle() {
    if (disabled) return;
    flipping = true;
    window.clearTimeout(flipTimer);
    flipTimer = window.setTimeout(() => {
      flipping = false;
    }, 220);
    onchange(!checked);
  }

  // M3 Expressive / tactile proportions: 52x32 track, 24 resting thumb,
  // 32x22 mid-toggle stretch, 38x34 lifted pill on hold.
  const thumbWidth = $derived(pressed ? (flipping ? 42 : 38) : flipping ? 32 : 24);
  const thumbHeight = $derived(pressed ? 34 : flipping ? 22 : 24);
  const centerX = $derived(checked ? 36 : 16);
  const thumbLeft = $derived(centerX - thumbWidth / 2);
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={label}
  {disabled}
  onclick={toggle}
  onpointerdown={() => {
    if (!disabled) pressed = true;
  }}
  onpointerup={() => (pressed = false)}
  onpointercancel={() => (pressed = false)}
  onpointerleave={() => (pressed = false)}
  class="md-focus relative inline-flex h-[32px] w-[52px] shrink-0 cursor-pointer items-center overflow-visible rounded-full transition-colors duration-[var(--md-motion-effects-default-dur)] [transition-timing-function:var(--md-motion-effects-default)] disabled:cursor-not-allowed disabled:opacity-45"
  style:background={checked ? "var(--md-primary)" : "var(--md-surface-highest)"}
>
  <span
    class="md-switch-thumb pointer-events-none absolute top-1/2 rounded-full"
    style:width="{thumbWidth}px"
    style:height="{thumbHeight}px"
    style:transform="translate3d({thumbLeft}px, -50%, 0)"
    style:background={pressed
      ? "#ffffff"
      : checked
        ? "var(--md-on-primary)"
        : "var(--md-on-surface-subtle)"}
    style:box-shadow={pressed ? "0 2px 8px var(--md-shadow-color)" : "none"}
  ></span>
</button>
