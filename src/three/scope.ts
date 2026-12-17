import {
  Color,
  LinearFilter,
  Mesh,
  NoColorSpace,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  type Texture,
} from "three";
import type { SceneHandle } from "./stage";

/**
 * The hero photo seen through a surveyor's scope. The picture breaks up into
 * survey points, and a round lens follows the pointer, magnifying what is
 * under it. Nothing is drawn while the scope is away.
 */
export function createScope(url: string): SceneHandle & {
  load(): Promise<void>;
  aim(x: number, y: number): void;
  show(on: boolean): void;
  lock(on: boolean): void;
} {
  const scene = new Scene();
  const camera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1);
  const geometry = new PlaneGeometry(1, 1);
  const uniforms = {
    uPhoto: { value: null as Texture | null },
    uAim: { value: new Vector2(0.34, 0.71) },
    uOn: { value: 0 },
    uLock: { value: 0 },
    uTime: { value: 0 },
    uRatio: { value: 1.25 }, // height / width
    uPx: { value: 1 / 256 }, // one CSS pixel, in widths
    uBrand: { value: new Color() },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPhoto;
      uniform vec2 uAim;
      uniform float uOn, uLock, uTime, uRatio, uPx;
      uniform vec3 uBrand;
      varying vec2 vUv;

      float stroke(float d, float w) { return 1.0 - smoothstep(w * uPx, (w + 1.0) * uPx, abs(d)); }

      void main() {
        vec2 ratio = vec2(1.0, uRatio);
        vec2 p = vUv * ratio;
        vec2 aim = uAim * ratio;
        vec2 q = p - aim;
        float d = length(q);

        // Outside the lens: the photo as survey points, spreading out from the aim.
        float n = 56.0;
        vec2 cell = floor(p * n) + 0.5;
        vec3 sampled = texture2D(uPhoto, cell / n / ratio).rgb;
        float light = dot(sampled, vec3(0.3, 0.59, 0.11));
        float dotSize = mix(0.16, 0.6, pow(light, 0.62));
        float dots = 1.0 - smoothstep(dotSize - 0.12, dotSize + 0.06, length(fract(p * n) - 0.5));
        vec3 field = mix(vec3(0.015, 0.03, 0.015), mix(uBrand * 0.85, sampled, 0.25), dots * (0.3 + 0.7 * pow(light, 0.6)));
        float spread = smoothstep(0.0, 0.25, uOn * 1.9 - d);

        // Inside: magnified, with a slight glass bulge.
        float radius = mix(0.33, 0.3, uLock) * smoothstep(0.0, 0.7, uOn);
        float k = clamp(d / max(radius, 0.001), 0.0, 1.0);
        float zoom = mix(1.0, mix(1.4, 1.55, uLock), smoothstep(0.2, 1.0, uOn));
        vec2 look = (aim + q / zoom * (1.0 + 0.16 * k * k)) / ratio;
        vec3 glass = texture2D(uPhoto, look).rgb;
        glass *= 1.0 - 0.5 * smoothstep(0.72, 1.0, k);

        // Crosshair: four hairs with a gap, distance marks, and a centre dot.
        float gap = mix(0.06, 0.17, uLock);
        float arm = step(gap, d);
        float marks = max(stroke(q.y, 0.3) * arm, stroke(q.x, 0.3) * arm);
        float tickX = stroke(fract(q.x / 0.045 + 0.5) * 0.045 - 0.0225, 0.3) * step(abs(q.y), 0.012) * arm;
        float tickY = stroke(fract(q.y / 0.045 + 0.5) * 0.045 - 0.0225, 0.3) * step(abs(q.x), 0.012) * arm;
        marks = max(marks * 0.8, max(tickX, tickY) * 0.8);
        marks = max(marks, (1.0 - uLock) * (1.0 - smoothstep(1.2 * uPx, 2.2 * uPx, d)));
        // opens around the face when locked, so it stays clear
        float angle = atan(q.y, q.x) + uTime * mix(0.8, 0.0, uLock) + 0.785;
        float quarter = step(0.62, abs(fract(angle / 1.5708) - 0.5) * 2.0);
        marks = max(marks, stroke(d - mix(0.12, 0.2, uLock), 0.8) * quarter);
        glass = mix(glass, uBrand, marks);

        float inside = 1.0 - smoothstep(radius - uPx, radius + uPx, d);
        float rim = stroke(d - radius, 1.2) * step(0.01, radius);
        // degree marks around the rim
        float degrees = step(0.86, abs(fract(atan(q.y, q.x) / 0.17453) - 0.5) * 2.0)
          * step(radius + 3.0 * uPx, d) * step(d, radius + 8.0 * uPx) * step(0.01, radius);

        vec3 color = mix(field, glass, inside);
        color = mix(color, uBrand, max(rim, degrees * 0.8));
        float alpha = max(spread, max(inside, rim)) * smoothstep(0.0, 0.12, uOn);
        gl_FragColor = vec4(color, alpha);
      }`,
  });
  scene.add(new Mesh(geometry, material));

  const target = uniforms.uAim.value.clone();
  let on = 0;
  let locked = 0;

  return {
    scene,
    camera,
    async load() {
      const t = await new TextureLoader().loadAsync(url);
      t.colorSpace = NoColorSpace; // pass sRGB values straight through
      t.minFilter = LinearFilter;
      t.generateMipmaps = false;
      uniforms.uPhoto.value = t;
    },
    aim(x, y) {
      target.set(x, y);
      if (uniforms.uOn.value < 0.02) uniforms.uAim.value.copy(target);
    },
    show(v) {
      on = v ? 1 : 0;
    },
    lock(v) {
      locked = v ? 1 : 0;
    },
    update(time, dt) {
      const ease = (rate: number) => 1 - Math.exp(-dt * rate);
      uniforms.uTime.value = time;
      uniforms.uOn.value += (on - uniforms.uOn.value) * ease(on ? 5 : 8);
      uniforms.uLock.value += (locked - uniforms.uLock.value) * ease(9);
      uniforms.uAim.value.lerp(target, ease(11));
      if (!on && uniforms.uOn.value < 0.004) uniforms.uOn.value = 0;
    },
    busy: () => on > 0 || uniforms.uOn.value > 0,
    resize(w, h) {
      uniforms.uRatio.value = h / w;
      uniforms.uPx.value = 1 / w;
    },
    setTheme(p) {
      uniforms.uBrand.value.setStyle(`#${p.brand.getHexString()}`, "srgb-linear");
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      uniforms.uPhoto.value?.dispose();
    },
  };
}
