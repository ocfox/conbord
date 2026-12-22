import { mount } from "svelte";
import "./app.css";
import App from "./App.svelte";

// Clean up stale Service Workers left over when replacing a PWA dashboard at the same path.
if ("serviceWorker" in navigator) {
  const scope = new URL("./", window.location.href).href;
  navigator.serviceWorker
    .getRegistrations()
    .then(async (regs) => {
      const stale = regs.filter((r) => r.scope === scope);
      if (stale.length === 0) return;
      await Promise.all(stale.map((r) => r.unregister()));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((k) => k.startsWith("workbox-")).map((k) => caches.delete(k)),
        );
      }
    })
    .catch(() => {});
}

const app = mount(App, {
  target: document.getElementById("app")!,
});

export default app;
