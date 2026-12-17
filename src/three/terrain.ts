import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
} from "three";
import type { SceneHandle } from "./stage";

/**
 * Hero scene: a living topographic sheet. Contour lines are computed in the
 * fragment shader from the surface height, and survey points sit on top.
 */
const surface = /* glsl */ `
  uniform float uTime;
  uniform float uRise;
  uniform vec2 uPointer;
  uniform float uPointerPower;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float elevation(vec2 p) {
    vec2 q = p * 0.11 + vec2(uTime * 0.018, 3.7);
    float h = noise(q) * 0.62 + noise(q * 2.1 + 11.0) * 0.27 + noise(q * 4.3 + 5.0) * 0.08;
    h = pow(h, 1.6) * 7.5;
    float d = distance(p, uPointer);
    h += uPointerPower * exp(-d * d * 0.09) * (1.1 + 0.35 * sin(d * 1.7 - uTime * 3.0));
    return h * uRise;
  }
`;

export function createTerrain(lite = false): SceneHandle & {
  pointer(x: number, y: number): void;
  scroll(progress: number): void;
} {
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 120);
  const uniforms = {
    uTime: { value: 0 },
    uRise: { value: 1 },
    uPointer: { value: new Vector2(0, 0) },
    uPointerPower: { value: 0 },
    uBg: { value: new Color() },
    uInk: { value: new Color() },
    uBrand: { value: new Color() },
    uDark: { value: 1 },
    uScale: { value: 1 },
  };

  const groundGeometry = new PlaneGeometry(64, 44, lite ? 100 : 190, lite ? 70 : 130);
  groundGeometry.rotateX(-Math.PI / 2);
  const ground = new Mesh(
    groundGeometry,
    new ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        ${surface}
        varying float vH;
        varying vec2 vP;
        varying float vDist;
        void main() {
          vec3 p = position;
          vP = p.xz;
          p.y = elevation(p.xz);
          vH = p.y;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vDist = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uBg, uInk, uBrand;
        uniform float uDark, uTime, uRise;
        varying float vH;
        varying vec2 vP;
        varying float vDist;
        float line(float v, float w) {
          float d = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-4);
          return 1.0 - smoothstep(w - 0.6, w + 0.6, d);
        }
        void main() {
          float minor = line(vH * 3.0, 0.55);
          float major = line(vH * 0.6, 1.0);
          float fade = 1.0 - smoothstep(13.0, 36.0, vDist);
          fade *= smoothstep(0.02, 0.25, uRise);
          // a survey line sweeping across the sheet
          float sweepX = mod(uTime * 4.5, 90.0) - 45.0;
          float s = vP.x + vP.y * 0.35 - sweepX;
          float sweep = smoothstep(-9.0, 0.0, s) * (1.0 - smoothstep(0.0, 0.25, s));
          float tint = clamp(vH / 5.5, 0.0, 1.0);
          vec3 col = mix(uBg, uInk, tint * mix(0.2, 0.022, uDark) * fade);
          float a = (minor * mix(0.34, 0.09, uDark) + major * mix(0.8, 0.34, uDark)) * (0.45 + 0.55 * tint);
          a = clamp(a + sweep * (minor * 0.5 + 0.05), 0.0, 1.0) * fade;
          gl_FragColor = vec4(mix(col, uInk, a), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  scene.add(ground);

  // Survey points on a loose grid.
  const cols = lite ? 30 : 46;
  const rows = lite ? 20 : 30;
  const positions = new Float32Array(cols * rows * 3);
  const seeds = new Float32Array(cols * rows);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < cols * rows; i += 1) {
    positions[i * 3] = ((i % cols) / (cols - 1) - 0.5) * 60 + (random() - 0.5) * 0.9;
    positions[i * 3 + 2] = (Math.floor(i / cols) / (rows - 1) - 0.5) * 40 + (random() - 0.5) * 0.9;
    seeds[i] = random();
  }
  const pointsGeometry = new BufferGeometry();
  pointsGeometry.setAttribute("position", new BufferAttribute(positions, 3));
  pointsGeometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  const points = new Points(
    pointsGeometry,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      vertexShader: /* glsl */ `
        ${surface}
        uniform float uScale;
        attribute float aSeed;
        varying float vA;
        void main() {
          vec3 p = position;
          p.y = elevation(p.xz) + 0.07;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = -mv.z;
          float pulse = pow(0.5 + 0.5 * sin(uTime * 1.1 + aSeed * 40.0), 6.0);
          vA = (0.35 + 0.65 * pulse) * (1.0 - smoothstep(12.0, 32.0, dist));
          gl_PointSize = (1.6 + aSeed * 1.8 + pulse * 2.2) * uScale * 15.0 / dist;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uInk;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(uInk, vA * (1.0 - smoothstep(0.3, 0.5, d)));
          #include <colorspace_fragment>
        }`,
    }),
  );
  scene.add(points);

  let scroll = 0;
  const pointerNdc = new Vector2(0, 0);
  const pointerTarget = new Vector2(0, 0);
  let pointerPower = 0;
  let narrow = false;

  return {
    scene,
    camera,
    pointer(x, y) {
      pointerNdc.set(x, y);
      pointerPower = 1;
    },
    scroll(progress) {
      scroll = progress;
    },
    update(time, dt) {
      const k = 1 - Math.exp(-dt * 1.9);
      uniforms.uTime.value = time;
      // Approximate where the pointer meets the ground plane.
      pointerTarget.set(pointerNdc.x * (narrow ? 5 : 13), -2 - pointerNdc.y * 8);
      uniforms.uPointer.value.lerp(pointerTarget, 1 - Math.exp(-dt * 4));
      uniforms.uPointerPower.value += (pointerPower - uniforms.uPointerPower.value) * k;

      camera.position.set(
        Math.sin(time * 0.05) * 0.8 + pointerNdc.x * 0.5,
        8.4 + scroll * 9,
        17 - scroll * 5,
      );
      camera.lookAt(0, narrow ? 2.2 : 1.6 - scroll * 3, -3);
    },
    resize(w, h) {
      narrow = w < 768;
      uniforms.uScale.value = Math.min(window.devicePixelRatio || 1, 1.5) * (h / 900 + 0.3);
    },
    setTheme(p) {
      uniforms.uBg.value.copy(p.bg);
      uniforms.uInk.value.copy(p.ink);
      uniforms.uBrand.value.copy(p.brand);
      uniforms.uDark.value = p.dark ? 1 : 0;
    },
    dispose() {
      groundGeometry.dispose();
      pointsGeometry.dispose();
      ground.material.dispose();
      points.material.dispose();
    },
  };
}
