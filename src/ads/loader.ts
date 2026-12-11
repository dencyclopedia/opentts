// Lazy ad loader (docs/ADS.md §4). Only built into the page when ADS_ENABLED is true: the base
// layout imports it dynamically behind that constant, so a production build contains none of it.
//
// It is network-agnostic: when a slot comes within one viewport it calls `window.__adsFill`, the
// hook an ad network's glue script provides (the ads test provides a fake one that paints a box of
// the slot's size). On fill the ad cross-fades in over the house panel inside the same box; with no
// fill the house panel stays. The box size never changes, so nothing shifts.
export {};
interface Fill {
  (
    target: HTMLElement,
    info: { zone: string; id: string; width: number; height: number },
  ): void | Promise<void>;
}
declare global {
  interface Window {
    __adsFill?: Fill;
  }
}

const requested = new Set<HTMLElement>();
const vh = () => window.innerHeight || 800;

/** At most one inline slot within 1.5 viewports of another (ADS §4). */
function tooCloseToAnother(slot: HTMLElement): boolean {
  if (slot.dataset.zone !== "inline") return false;
  const y = slot.getBoundingClientRect().top + scrollY;
  for (const other of requested) {
    if (other === slot || other.dataset.zone !== "inline") continue;
    if (Math.abs(other.getBoundingClientRect().top + scrollY - y) < 1.5 * vh())
      return true;
  }
  return false;
}

function request(slot: HTMLElement): void {
  const target = slot.querySelector<HTMLElement>("[data-ad-target]");
  if (!target || requested.has(slot) || tooCloseToAnother(slot)) return;
  requested.add(slot);
  const box = target.getBoundingClientRect();
  const fill = window.__adsFill;
  if (!fill) return; // no network connected: the house panel stays
  Promise.resolve(
    fill(target, {
      zone: slot.dataset.zone ?? "",
      id: slot.dataset.slotId ?? "",
      width: Math.round(box.width),
      height: Math.round(box.height),
    }),
  ).then(
    () => {
      if (target.childElementCount > 0) target.dataset.filled = "true";
    },
    () => undefined,
  );
}

/** The anchor never stacks on the mini-player and hides while audio plays in the arena. */
function watchAnchor(): void {
  const anchor = document.querySelector<HTMLElement>(
    '.adslot[data-zone="anchor"]',
  );
  if (!anchor) return;
  const update = () => {
    const mini = document.querySelector('[data-testid="miniplayer"]');
    const playing = document.body.dataset.audioPlaying === "true";
    anchor.toggleAttribute("data-suppressed", Boolean(mini) || playing);
  };
  new MutationObserver(update).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-audio-playing"],
  });
  update();
}

function start(): void {
  const slots = [
    ...document.querySelectorAll<HTMLElement>('.adslot[data-ads="on"]'),
  ];
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) request(e.target as HTMLElement);
    },
    { rootMargin: "100% 0px" },
  );
  for (const s of slots) io.observe(s);
  watchAnchor();
}

// After the page is interactive, never during start-up of a model download.
if (document.readyState === "complete") setTimeout(start, 0);
else addEventListener("load", () => setTimeout(start, 0), { once: true });
