/** Pointer-coordinate MD3 ripple attachment. */
export function ripple(node: HTMLElement): () => void {
  const onPointerDown = (e: PointerEvent) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = node.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2.1;
    const span = document.createElement("span");
    span.className = "md-ripple";
    span.style.width = `${size}px`;
    span.style.height = `${size}px`;
    span.style.left = `${e.clientX - rect.left - size / 2}px`;
    span.style.top = `${e.clientY - rect.top - size / 2}px`;
    node.appendChild(span);

    const cleanup = () => {
      span.classList.add("md-ripple-out");
      window.setTimeout(() => span.remove(), 260);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
      window.removeEventListener("pointerleave", cleanup);
    };
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
    window.addEventListener("pointerleave", cleanup);
  };

  node.addEventListener("pointerdown", onPointerDown);
  return () => {
    node.removeEventListener("pointerdown", onPointerDown);
  };
}

/**
 * prism_ui ElasticPress (navigation_dock.dart):
 * Swells slightly on press and gently pulls toward pointer motion, settling on a spring.
 */
export function elasticPress(node: HTMLElement): () => void {
  let down = false;
  let startX = 0;
  let startY = 0;

  const apply = (sx: number, sy: number, tx = 0, ty = 0) => {
    node.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    down = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = node.getBoundingClientRect();
    const side = Math.max(rect.width, rect.height, 40);
    // prism_ui growthOf: capped ~6px outward swell
    const g = Math.min(0.055, 6 / side);
    apply(1 + g, 1 + g);
  };

  const onMove = (e: PointerEvent) => {
    if (!down) return;
    const dx = Math.max(-4, Math.min(4, (e.clientX - startX) * 0.12));
    const dy = Math.max(-3, Math.min(3, (e.clientY - startY) * 0.12));
    const rect = node.getBoundingClientRect();
    const side = Math.max(rect.width, rect.height, 40);
    const g = Math.min(0.055, 6 / side);
    apply(1 + g, 1 + g, dx, dy);
  };

  const release = () => {
    if (!down) return;
    down = false;
    node.style.transform = "";
  };

  node.classList.add("md-elastic");
  node.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  return () => {
    node.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
  };
}
