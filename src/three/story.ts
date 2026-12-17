import { BufferAttribute, BufferGeometry, Color, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3 } from "three";
import cairo from "@/content/cairo-geo.json";
import globe from "@/content/globe.json";
import type { SceneHandle } from "./stage";

/**
 * The opening story, told by one cloud of points that keeps rearranging:
 * globe, surveyed ground, map of Cairo, web interface, and finally all three
 * layers together. Scroll position decides where in the story we are.
 */

let seed = 5;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];

type V = [number, number, number];

/** Lay a flat drawing (x, y up the page, h height) down on a tilted table. */
const tilt = (x: number, y: number, h: number, angle: number): V => [
  x,
  y * Math.cos(angle) + h * Math.sin(angle),
  -y * Math.sin(angle) + h * Math.cos(angle),
];

const onGlobe = (lng: number, lat: number, r: number): V => {
  // Egypt faces the viewer.
  const a = ((lng - 31) * Math.PI) / 180;
  const b = (lat * Math.PI) / 180;
  const p = new Vector3(Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)).multiplyScalar(r);
  p.applyAxisAngle(new Vector3(1, 0, 0), 0.38);
  return [p.x, p.y, p.z];
};

const hill = (x: number, y: number) =>
  1.5 * Math.exp(-((x + 1.1) ** 2 * 0.45 + (y - 0.4) ** 2 * 0.8)) +
  1.05 * Math.exp(-((x - 1.6) ** 2 * 0.6 + (y + 0.5) ** 2 * 0.9)) +
  0.1 * Math.sin(x * 2.1 + y * 1.3);

/** Evenly weighted random points along polylines. */
function lineSampler(lines: number[][][]) {
  const parts: { a: number[]; b: number[]; end: number }[] = [];
  let total = 0;
  for (const line of lines)
    for (let i = 1; i < line.length; i += 1) {
      total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
      parts.push({ a: line[i - 1], b: line[i], end: total });
    }
  return () => {
    const at = random() * total;
    const s = parts.find((p) => p.end >= at)!;
    const t = random();
    return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
  };
}

/** Outline of a browser window with code inside, sampled from a canvas. */
function windowPoints(): [number, number][] {
  const c = document.createElement("canvas");
  c.width = 660;
  c.height = 430;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.lineWidth = 5;
  g.strokeRect(6, 6, 648, 418);
  g.fillRect(6, 58, 648, 4);
  for (let i = 0; i < 3; i += 1) {
    g.beginPath();
    g.arc(34 + i * 26, 33, 8, 0, 7);
    g.fill();
  }
  g.fillRect(140, 26, 300, 13);
  g.font = "700 190px ui-monospace, Menlo, Consolas, monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.direction = "ltr";
  [..."</>"].forEach((ch, i) => g.fillText(ch, 330 + (i - 1) * 120, 245));
  const data = g.getImageData(0, 0, 660, 430).data;
  const out: [number, number][] = [];
  for (let y = 0; y < 430; y += 2)
    for (let x = 0; x < 660; x += 2) if (data[(y * 660 + x) * 4 + 3] > 120) out.push([(x - 330) / 105, (215 - y) / 105]);
  return out;
}

export const STORY_BEATS = 5;

export function createStory({ lite, rtl }: { lite: boolean; rtl: boolean }): SceneHandle & {
  progress(p: number): void;
} {
  const count = lite ? 2600 : 5200;
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);
  const shapes = Array.from({ length: STORY_BEATS }, () => new Float32Array(count * 3));
  const tags = new Float32Array(count * 3); // seed, in Egypt, on the Nile

  const pixels = windowPoints();
  const river = lineSampler(cairo.river);
  const roads = lineSampler([...cairo.roads, ...cairo.rail]);
  const edge = lineSampler(cairo.urban.map((r) => [...r, r[0]]));
  const inside = ([lng, lat]: number[]) => lng > 30.95 && lng < 31.52 && lat > 29.82 && lat < 30.24;
  const flat = ([lng, lat]: number[]) => [(lng - 31.235) * 10.4, (lat - 30.03) * 12] as const;

  const mapPoint = (isRiver: boolean): readonly [number, number] => {
    for (let k = 0; k < 40; k += 1) {
      const p = isRiver ? river() : random() < 0.45 ? edge() : roads();
      if (!inside(p)) continue;
      const [x, y] = flat(p);
      const w = isRiver ? 0.09 : 0.012;
      return [x + (random() - 0.5) * w * 2, y + (random() - 0.5) * w * 2];
    }
    return [0, 0];
  };

  const columns = Math.round(Math.sqrt(count * 1.5));
  for (let i = 0; i < count; i += 1) {
    const s = random();
    const egypt = i % 48 === 0;
    const nile = i % 4 === 0;
    tags.set([s, egypt ? 1 : 0, nile ? 1 : 0], i * 3);

    const source = egypt ? globe.egypt : globe.land;
    const g = Math.floor(random() * (source.length / 2)) * 2;
    shapes[0].set(onGlobe(source[g] + (random() - 0.5), source[g + 1] + (random() - 0.5), 2.45), i * 3);

    const gx = ((i % columns) / (columns - 1) - 0.5) * 5.9;
    const gy = (Math.floor(i / columns) / (Math.ceil(count / columns) - 1) - 0.5) * 4.6;
    shapes[1].set(tilt(gx, gy, hill(gx, gy) - 0.5, 1.02), i * 3);

    const [mx, my] = mapPoint(nile);
    shapes[2].set(tilt(mx, my, 0, 0.62), i * 3);

    const [wx, wy] = pick(pixels);
    shapes[3].set([wx, wy, (random() - 0.5) * 0.06], i * 3);

    // Data at the bottom, the map in the middle, the interface on top.
    const layer = nile ? 1 : i % 3;
    let lx = 0;
    let ly = 0;
    if (layer === 0) {
      lx = (Math.round(random() * 18) / 18 - 0.5) * 4.6;
      ly = (Math.round(random() * 12) / 12 - 0.5) * 3;
    } else if (layer === 1) {
      const [ax, ay] = mapPoint(nile);
      lx = ax * 0.76;
      ly = ay * 0.6;
    } else {
      const [ax, ay] = pick(pixels);
      lx = ax * 0.74;
      ly = ay * 0.74;
    }
    const p = tilt(lx, ly, (layer - 1) * 1.75, 1.08);
    shapes[4].set(p, i * 3);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(shapes[0], 3));
  shapes.slice(1).forEach((a, i) => geometry.setAttribute(`p${i + 1}`, new BufferAttribute(a, 3)));
  geometry.setAttribute("tag", new BufferAttribute(tags, 3));

  const uniforms = {
    uP: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: 1 },
    uInk: { value: new Color() },
    uRiver: { value: new Color() },
    uDark: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uP, uTime, uSize, uDark;
      attribute vec3 p1, p2, p3, p4, tag;
      varying float vA;
      varying float vRiver;
      float part(float i) { return smoothstep(0.0, 1.0, clamp((uP - i) * 1.4 - tag.x * 0.4, 0.0, 1.0)); }
      void main() {
        float a = part(0.0), b = part(1.0), c = part(2.0), d = part(3.0);
        vec3 p = mix(mix(mix(mix(position, p1, a), p2, b), p3, c), p4, d);
        float flight = 4.0 * (a * (1.0 - a) + b * (1.0 - b) + c * (1.0 - c) + d * (1.0 - d));
        vec3 dir = vec3(sin(tag.x * 91.0), cos(tag.x * 57.0), sin(tag.x * 33.0 + 1.0));
        p += dir * flight * 0.55;
        p.y += sin(uTime * 0.9 + tag.x * 30.0) * 0.012;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vec4 mv = viewMatrix * world;
        // the far side of the globe stays faint
        float front = mix(smoothstep(-1.2, 1.4, p.z), 1.0, a);
        float hot = tag.y * (1.0 - a);
        vRiver = tag.z * b * (1.0 - c) + tag.z * d;
        vA = mix(0.12, mix(0.95, 0.8, uDark), front) * (0.55 + 0.45 * tag.x) + hot * 0.5 + vRiver * 0.25;
        gl_PointSize = uSize * (1.0 + tag.x * 0.6 + hot * 0.9 + vRiver * 0.5) * (10.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uRiver;
      varying float vA;
      varying float vRiver;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(mix(uInk, uRiver, clamp(vRiver, 0.0, 1.0)), min(vA, 1.0) * (1.0 - smoothstep(0.34, 0.5, d)));
        #include <colorspace_fragment>
      }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  let target = 0;
  let narrow = false;

  return {
    scene,
    camera,
    progress(p) {
      target = p;
    },
    update(time, dt) {
      // Hold each shape while its text is being read, and morph in between.
      const i = Math.min(STORY_BEATS - 2, Math.floor(target));
      const f = Math.max(0, Math.min(1, (target - i - 0.22) / 0.56));
      uniforms.uP.value += (i + f - uniforms.uP.value) * (1 - Math.exp(-dt * 7));
      uniforms.uTime.value = time;
      points.rotation.y = Math.sin(time * 0.22) * 0.3;
    },
    resize(w, h) {
      narrow = w <= h;
      const aspect = w / h;
      camera.position.z = narrow ? Math.max(10.5, 9.7 / aspect) : Math.max(10.5, 16.5 / aspect);
      // Leave room for the text: beside it on wide screens, below it on phones.
      const half = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      points.position.set(narrow ? 0 : half * aspect * 0.39 * (rtl ? -1 : 1), narrow ? half * 0.36 : 0, 0);
      uniforms.uSize.value = Math.min(window.devicePixelRatio || 1, 1.5) * (narrow ? 3 : 2.4);
    },
    setTheme(p) {
      uniforms.uInk.value.copy(p.ink);
      uniforms.uRiver.value.set(p.dark ? "#3aa6ff" : "#1f7fd6");
      uniforms.uDark.value = p.dark ? 1 : 0;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
