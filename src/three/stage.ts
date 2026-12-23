import {
  Color,
  HalfFloatType,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type OrthographicCamera,
  type Scene,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

export type SceneHandle = {
  scene: Scene;
  camera: PerspectiveCamera | OrthographicCamera;
  update(time: number, dt: number): void;
  resize?(width: number, height: number, pixelRatio: number): void;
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

/** Neon bloom over a scene. The scene must paint its own background: bloom does not keep transparency. */
function createGlow(renderer: WebGLRenderer, { scene, camera }: SceneHandle, strength: number) {
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  const blur = new UnrealBloomPass(new Vector2(1, 1), strength, 0.5, 0.08);
  const passes = [new RenderPass(scene, camera), blur, new OutputPass()];
  passes.forEach((p) => composer.addPass(p));
  return {
    composer,
    resize(w: number, h: number, dpr: number) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      blur.setSize((w * dpr) / 2, (h * dpr) / 2); // it is blurred anyway, and a quarter of the work
    },
    dispose() {
      passes.forEach((p) => p.dispose());
      composer.dispose();
    },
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
  { onFirstFrame, lite = false, glow = 0 }: { onFirstFrame?: () => void; lite?: boolean; glow?: number } = {},
): Stage {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !lite,
    alpha: true,
    powerPreference: "low-power",
  });
  // Dark theme only: on a light page bloom just washes the colours out.
  let bloom = glow && !lite ? createGlow(renderer, handle, glow) : null;
  let dark = true;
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
    if (bloom && dark) bloom.composer.render(dt);
    else renderer.render(handle.scene, handle.camera);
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

    // Check speed every 20 frames: lower the resolution first, then drop the glow, then stop moving.
    frames += 1;
    if (frames > 0) spent += gap;
    if (frames === 20) {
      const average = spent / frames;
      if (bloom && dark && average > 0.04 && (dpr <= minDpr || average > 0.09)) {
        bloom.dispose();
        bloom = null;
      } else if (average > 0.09 || (average > 0.06 && dpr <= minDpr)) {
        still = true;
        stop();
        draw(0);
        return;
      } else if (average > (lite ? 0.045 : 0.03) && dpr > minDpr) {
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
    bloom?.resize(w, h, dpr);
    if ("aspect" in handle.camera) {
      handle.camera.aspect = w / h;
      handle.camera.updateProjectionMatrix();
    }
    handle.resize?.(w, h, dpr);
    wake();
  };

  const applyTheme = () => {
    const palette = readPalette();
    dark = palette.dark;
    handle.setTheme(palette);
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
      bloom?.dispose();
      renderer.dispose();
    },
  };
}
