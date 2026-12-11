// The Voice Galaxy in 3D (docs/DESIGN.md §6.3). Loaded only on desktop with WebGL2 and without reduced
// motion (the island decides). x = median pitch, y = words per minute, z = model layer, colour = voice.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three";

export interface Star {
  id: string;
  x: number;
  y: number;
  z: number;
  /** Solid colour per theme. */
  dark: string;
  light: string;
}

export interface GalaxyHandle {
  setFilter(ids: Set<string> | null): void;
  setTheme(t: "dark" | "light"): void;
  dispose(): void;
}

export function mountGalaxy3D(
  el: HTMLElement,
  stars: Star[],
  theme: "dark" | "light",
  on: {
    hover(id: string | null): void;
    pick(id: string): void;
    lost(): void;
  },
): GalaxyHandle {
  const w = el.clientWidth || 720;
  const h = Math.round(w * 0.58);
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute(
    "aria-label",
    "3D voice map. The table below lists the same voices.",
  );
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "auto";
  renderer.domElement.style.cursor = "grab";
  renderer.domElement.style.touchAction = "none";
  el.append(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(0, 0.2, 4.6);
  const group = new Group();
  scene.add(group);

  const n = stars.length;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const base = new Float32Array(n * 3);
  const colorOf = (s: Star, t: "dark" | "light") =>
    new Color(t === "dark" ? s.dark : s.light);
  stars.forEach((s, i) => {
    pos[i * 3] = s.x;
    pos[i * 3 + 1] = s.y;
    pos[i * 3 + 2] = s.z;
  });
  const fill = (t: "dark" | "light") => {
    stars.forEach((s, i) => {
      const c = colorOf(s, t);
      base[i * 3] = c.r;
      base[i * 3 + 1] = c.g;
      base[i * 3 + 2] = c.b;
    });
    col.set(base);
  };
  let filter: Set<string> | null = null;
  const applyFilter = () => {
    stars.forEach((s, i) => {
      const on = !filter || filter.has(s.id);
      const k = on ? 1 : 0.1;
      col[i * 3] = base[i * 3]! * k;
      col[i * 3 + 1] = base[i * 3 + 1]! * k;
      col[i * 3 + 2] = base[i * 3 + 2]! * k;
    });
    geometry.attributes["color"]!.needsUpdate = true;
  };
  fill(theme);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("color", new BufferAttribute(col, 3));
  const material = new PointsMaterial({
    size: 0.075,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    sizeAttenuation: true,
  });
  const points = new Points(geometry, material);
  group.add(points);

  // Light axis guides so the space reads as data, not decoration.
  const ray = new Raycaster();
  ray.params.Points = { threshold: 0.07 };
  const pointer = new Vector2(-9, -9);
  let hovered: number | null = null;
  let dragging = false;
  let last = { x: 0, y: 0 };
  let rotX = -0.12;
  let rotY = 0.35;
  let raf = 0;
  let visible = true;
  let alive = true;

  const pickAt = (ev: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((ev.clientX - r.left) / r.width) * 2 - 1,
      -((ev.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObject(points)[0];
    return hit?.index ?? null;
  };

  const onMove = (ev: PointerEvent) => {
    if (dragging) {
      rotY += (ev.clientX - last.x) * 0.005;
      rotX += (ev.clientY - last.y) * 0.005;
      rotX = Math.max(-1.2, Math.min(1.2, rotX));
      last = { x: ev.clientX, y: ev.clientY };
      return;
    }
    const idx = pickAt(ev);
    if (idx !== hovered) {
      hovered = idx;
      on.hover(idx === null ? null : stars[idx]!.id);
      renderer.domElement.style.cursor = idx === null ? "grab" : "pointer";
    }
  };
  const onDown = (ev: PointerEvent) => {
    dragging = true;
    last = { x: ev.clientX, y: ev.clientY };
    renderer.domElement.setPointerCapture(ev.pointerId);
    renderer.domElement.style.cursor = "grabbing";
  };
  const onUp = (ev: PointerEvent) => {
    const moved = Math.hypot(ev.clientX - last.x, ev.clientY - last.y);
    dragging = false;
    renderer.domElement.style.cursor = "grab";
    const idx = pickAt(ev);
    if (idx !== null && moved < 4) on.pick(stars[idx]!.id);
  };
  const canvas = renderer.domElement;
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", () => {
    hovered = null;
    on.hover(null);
  });
  const onLost = () => {
    on.lost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  const io = new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
  });
  io.observe(el);

  const tick = () => {
    if (!alive) return;
    if (visible) {
      if (!dragging) rotY += 0.0012; // slow orbit when idle
      group.rotation.x = rotX;
      group.rotation.y = rotY;
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(tick);
  };
  tick();

  return {
    setFilter(ids) {
      filter = ids;
      applyFilter();
    },
    setTheme(t) {
      fill(t);
      applyFilter();
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
