import { Color, WebGLRenderer, type PerspectiveCamera, type OrthographicCamera, type Scene } from "three";

export type SceneHandle = {
  scene: Scene;
  camera: PerspectiveCamera | OrthographicCamera;
  update(time: number, dt: number): void;
  resize?(width: number, height: number): void;
  setTheme(palette: Palette): void;
  /** Return false when nothing is moving, and drawing stops until `wake()`. */
  busy?(): boolean;
  dispose(): void;
};

export type Palette = { dark: boolean; bg: Color; ink: Color; brand: Color; muted: Color };

export type Stage = { wake(): void; destroy(): void };

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => new Color(css.getPropertyValue(name).trim());
  return {
    dark: document.documentElement.classList.contains("dark"),
    bg: color("--background"),
    ink: color("--brand-ink"),
    brand: color("--brand"),
    muted: color("--muted-foreground"),
  };
}

/**
 * Runs one Three.js scene on a canvas and keeps it cheap:
 * draws only while visible, caps pixel density, lowers it further on slow
 * devices, follows the page theme, and frees the GPU on unmount.
 */
export function createStage(
  canvas: HTMLCanvasElement,
  handle: SceneHandle,
  { onFirstFrame, lite = false }: { onFirstFrame?: () => void; lite?: boolean } = {},
): Stage {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !lite,
    alpha: true,
    powerPreference: "low-power",
  });
  let dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.5);
  const minDpr = 0.75;
  // Phones draw at 30 frames a second to save battery.
  const interval = lite ? 1 / 30 : 0;
  // A still picture, redrawn only on change: reduced motion, or a device too slow for 3D.
  let still = prefersReducedMotion();

  let raf = 0;
  let last = 0;
  let time = 0;
  let onScreen = false;
  let first = true;
  let frames = -4; // the first few include shader compilation
  let spent = 0;

  const draw = (dt: number) => {
    time += dt;
    handle.update(time, dt);
    renderer.render(handle.scene, handle.camera);
    if (first) {
      first = false;
      onFirstFrame?.();
    }
  };

  const loop = (now: number) => {
    raf = 0;
    if (last && interval && (now - last) / 1000 < interval - 0.004) return start();
    const gap = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    draw(Math.min(gap, 0.05));

    // Check speed every 20 frames: lower the resolution first, then stop moving.
    frames += 1;
    if (frames > 0) spent += gap;
    if (frames === 20) {
      const average = spent / frames;
      if (average > 0.09 || (average > 0.06 && dpr <= minDpr)) {
        still = true;
        stop();
        draw(0);
        return;
      }
      if (average > (lite ? 0.045 : 0.03) && dpr > minDpr) {
        dpr = Math.max(minDpr, dpr * 0.75);
        resize();
      }
      frames = 0;
      spent = 0;
    }
    if (handle.busy && !handle.busy()) {
      last = 0;
      return;
    }
    start();
  };

  const start = () => {
    if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  const wake = () => {
    if (still) {
      if (onScreen) draw(10);
    } else start();
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if ("aspect" in handle.camera) {
      handle.camera.aspect = w / h;
      handle.camera.updateProjectionMatrix();
    }
    handle.resize?.(w, h);
    wake();
  };

  const applyTheme = () => {
    handle.setTheme(readPalette());
    wake();
  };

  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) wake();
    else stop();
  });
  const ro = new ResizeObserver(resize);
  const mo = new MutationObserver(applyTheme);
  const onVisibility = () => (document.hidden ? stop() : wake());

  applyTheme();
  resize();
  io.observe(canvas);
  ro.observe(canvas);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", onVisibility);

  return {
    wake,
    destroy() {
      stop();
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      handle.dispose();
      renderer.dispose();
    },
  };
}
