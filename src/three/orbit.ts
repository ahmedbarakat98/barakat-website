import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineDashedMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  QuadraticBezierCurve3,
  Raycaster,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Sphere,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import globe from "@/content/globe.json";
import type { SceneHandle } from "./stage";

const CAIRO = [31.24, 30.05];
const CITIES = [[2, 48], [13, 52], [-3, 40], [55, 25], [77, 20], [36, -1], [46, 24]];
/** Size against the globe, tilt, speed and starting angle of each satellite's orbit. */
const ORBITS = [
  { size: 1.18, tilt: [2.1, 0.35], speed: 0.11, start: 4.4 },
  { size: 1.3, tilt: [0.65, 0.6], speed: -0.08, start: 5.1 },
  { size: 1.42, tilt: [1.45, -0.5], speed: 0.06, start: 4.0 },
];

/** Unit vector for a place, with longitude 31 (Egypt) facing the viewer. */
const place = (lng: number, lat: number, r = 1) => {
  const a = ((lng - 31) * Math.PI) / 180;
  const b = (lat * Math.PI) / 180;
  return new Vector3(Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)).multiplyScalar(r);
};

/** Hero scene: the globe as survey points, links running out of Cairo, and satellites passing over. */
export function createOrbit({ lite, rtl }: { lite: boolean; rtl: boolean }): SceneHandle & {
  pointer(x: number, y: number): void;
  /** Send a ring of light over the globe from this screen point, or from Cairo if it misses. */
  pulse(x: number, y: number): void;
  scroll(progress: number): void;
} {
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 100);
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
  let seed = 9;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const side = rtl ? -1 : 1; // the globe sits away from the text, and the orbits mirror with it
  const system = new Group(); // globe and orbits, radius 1
  const earth = new Group();
  system.add(earth);
  scene.add(system);

  const uniforms = {
    uTime: { value: 0 },
    uScale: { value: 1 },
    uPulse: { value: new Vector4(0, 0, 1, -100) }, // direction on the globe, start time
    uInk: { value: new Color() },
    uHot: { value: new Color() },
  };

  // The solid core hides whatever is on the far side.
  const coreMaterial = keep(new MeshBasicMaterial());
  earth.add(new Mesh(keep(new SphereGeometry(0.992, 64, 40)), coreMaterial));

  const lines: number[] = [];
  for (let lat = -75; lat <= 75; lat += 15)
    for (let lng = 0; lng < 360; lng += 4) lines.push(...place(lng, lat), ...place(lng + 4, lat));
  for (let lng = 0; lng < 360; lng += 15)
    for (let lat = -75; lat < 75; lat += 5) lines.push(...place(lng, lat), ...place(lng, lat + 5));
  const gridGeometry = keep(new BufferGeometry());
  gridGeometry.setAttribute("position", new BufferAttribute(new Float32Array(lines), 3));
  const gridMaterial = keep(new LineBasicMaterial({ transparent: true, depthWrite: false }));
  earth.add(new LineSegments(gridGeometry, gridMaterial));

  // Land, Egypt in a brighter tone, and the linked cities as larger dots.
  const positions: number[] = [];
  const tags: number[] = []; // seed, hot, size
  const scatter = (list: number[], copies: number, spread: number, hot: number) => {
    for (let i = 0; i < list.length; i += 2)
      for (let k = 0; k < copies; k += 1) {
        positions.push(...place(list[i] + (random() - 0.5) * spread, list[i + 1] + (random() - 0.5) * spread));
        tags.push(random(), hot, 1);
      }
  };
  scatter(globe.land, lite ? 2 : 5, 2.4, 0);
  scatter(globe.egypt, lite ? 3 : 6, 1.4, 1);
  for (const [lng, lat] of [CAIRO, ...CITIES]) {
    positions.push(...place(lng, lat, 1.004));
    tags.push(1, 1, 3);
  }
  const landGeometry = keep(new BufferGeometry());
  landGeometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  landGeometry.setAttribute("tag", new BufferAttribute(new Float32Array(tags), 3));
  const landMaterial = keep(
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime, uScale;
        uniform vec4 uPulse;
        attribute vec3 tag;
        varying float vA, vHot;
        void main() {
          float age = uTime - uPulse.w;
          float d = acos(clamp(dot(normalize(position), uPulse.xyz), -1.0, 1.0)) - age * 1.1;
          float ring = smoothstep(-0.35, 0.0, d) * (1.0 - smoothstep(0.0, 0.05, d)) * exp(-age * 0.8);
          float twinkle = pow(0.5 + 0.5 * sin(uTime * 1.1 + tag.x * 40.0), 6.0);
          vHot = max(tag.y, ring * 0.7);
          vA = 0.35 + 0.45 * tag.x + 0.2 * twinkle + ring;
          vec4 mv = modelViewMatrix * vec4(position * (1.0 + ring * 0.02), 1.0);
          gl_PointSize = uScale * tag.z * (1.0 + 0.4 * tag.x + ring) * 19.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uInk, uHot;
        varying float vA, vHot;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(mix(uInk, uHot, vHot), min(vA, 1.0) * (1.0 - smoothstep(0.32, 0.5, d)));
          #include <colorspace_fragment>
        }`,
    }),
  );
  earth.add(new Points(landGeometry, landMaterial));

  // Links from Cairo, each with a light running along it.
  const cairo = place(CAIRO[0], CAIRO[1]);
  CITIES.forEach(([lng, lat], i) => {
    const end = place(lng, lat);
    const middle = cairo.clone().add(end).setLength(1 + cairo.distanceTo(end) * 0.42);
    const link = new Mesh(
      keep(new TubeGeometry(new QuadraticBezierCurve3(cairo, middle, end), 40, lite ? 0.007 : 0.0026, 5)),
      keep(
        new ShaderMaterial({
          uniforms: { ...uniforms, uOffset: { value: i / CITIES.length } },
          transparent: true,
          depthWrite: false,
          vertexShader: `varying float vT; void main() { vT = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: /* glsl */ `
            uniform vec3 uInk, uHot;
            uniform float uTime, uOffset;
            varying float vT;
            void main() {
              float d = fract(uTime * 0.22 + uOffset) * 1.5 - vT;
              float light = smoothstep(0.3, 0.0, d) * step(0.0, d);
              gl_FragColor = vec4(mix(uInk, uHot, light * 0.7), 0.4 + 0.6 * light);
              #include <colorspace_fragment>
            }`,
        }),
      ),
    );
    earth.add(link);
  });

  // Signal rings spreading from Cairo.
  const ringGeometry = keep(new RingGeometry(0.95, 1, 64));
  const rings = [0, 1, 2].map(() => {
    const material = keep(new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide }));
    const mesh = new Mesh(ringGeometry, material);
    mesh.position.copy(cairo).multiplyScalar(1.012);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), cairo);
    earth.add(mesh);
    return { mesh, material };
  });

  // Orbits and satellites.
  const circle = keep(new BufferGeometry());
  circle.setFromPoints(
    Array.from({ length: 241 }, (_, i) => new Vector3(Math.cos((i / 240) * Math.PI * 2), 0, Math.sin((i / 240) * Math.PI * 2))),
  );
  const orbitMaterial = keep(
    new LineDashedMaterial({ transparent: true, opacity: 0.5, dashSize: 0.035, gapSize: 0.025, depthWrite: false }),
  );
  const bodyMaterial = keep(new MeshBasicMaterial());
  const panelMaterial = keep(new MeshBasicMaterial());
  const body = keep(new BoxGeometry(0.02, 0.02, 0.02));
  const panel = keep(new BoxGeometry(0.044, 0.018, 0.002));
  const satellites = ORBITS.map((orbit) => {
    const path = new LineLoop(circle, orbitMaterial);
    path.computeLineDistances();
    path.scale.setScalar(orbit.size);
    path.rotation.set(orbit.tilt[0], 0, orbit.tilt[1] * side);
    const craft = new Group();
    craft.add(new Mesh(body, bodyMaterial));
    for (const x of [-0.038, 0.038]) {
      const wing = new Mesh(panel, panelMaterial);
      wing.position.x = x;
      craft.add(wing);
    }
    system.add(path, craft);
    return { orbit, path, craft };
  });

  const pointerNow = new Vector2();
  const pointerTarget = new Vector2();
  const raycaster = new Raycaster();
  const hit = new Vector3();
  let progress = 0;
  let turn = 0;
  let tip = 0;

  return {
    scene,
    camera,
    pointer(x, y) {
      pointerTarget.set(x, y);
    },
    pulse(x, y) {
      raycaster.setFromCamera(new Vector2(x, y), camera);
      const ball = new Sphere(system.position, system.scale.x);
      if (raycaster.ray.intersectSphere(ball, hit)) earth.worldToLocal(hit).normalize();
      else hit.copy(cairo);
      uniforms.uPulse.value.set(hit.x, hit.y, hit.z, uniforms.uTime.value);
    },
    scroll(p) {
      progress = p;
    },
    update(time, dt) {
      uniforms.uTime.value = time;
      pointerNow.lerp(pointerTarget, 1 - Math.exp(-dt * 3));
      // Sways instead of spinning, so Egypt never leaves the picture.
      earth.rotation.set(tip - pointerNow.y * 0.08, turn + Math.sin(time * 0.16) * 0.1 + pointerNow.x * 0.05, 0);
      camera.position.z = 19 - progress * 5;
      rings.forEach(({ mesh, material }, i) => {
        const wave = (time * 0.28 + i / 3) % 1;
        mesh.scale.setScalar(0.02 + wave * 0.13);
        material.opacity = (1 - wave) * 0.9;
      });
      for (const { orbit, path, craft } of satellites) {
        const a = orbit.start + time * orbit.speed;
        craft.position.set(Math.cos(a) * side, 0, Math.sin(a)).applyEuler(path.rotation).multiplyScalar(orbit.size);
      }
    },
    resize(w, h, dpr) {
      const aspect = w / h;
      const halfHeight = Math.tan((camera.fov * Math.PI) / 360) * 19;
      const halfWidth = halfHeight * aspect;
      if (w < 768 && aspect < 1) {
        // Phones: in the free space beside the photo, above the text.
        system.position.set(side * halfWidth * 0.6, halfHeight * 0.52, 0);
        system.scale.setScalar(halfWidth * 0.62);
        turn = 0;
        tip = 0.3;
      } else {
        system.position.set(side * halfWidth * 0.43, -halfHeight * 0.55, 0);
        system.scale.setScalar(halfHeight * 1.12 * Math.min(1, aspect / 1.65));
        turn = -side * 0.55;
        tip = 0.02;
      }
      uniforms.uScale.value = dpr * (lite ? 1.5 : 1.7 * Math.max(0.7, h / 810));
    },
    setTheme(p) {
      scene.background = p.bg;
      uniforms.uInk.value.copy(p.ink);
      uniforms.uHot.value.set(p.dark ? "#eaffe0" : "#5c3a00");
      coreMaterial.color.copy(p.bg).lerp(p.ink, p.dark ? 0.012 : 0.07);
      gridMaterial.color.copy(p.ink);
      gridMaterial.opacity = p.dark ? 0.14 : 0.2;
      orbitMaterial.color.copy(p.ink);
      bodyMaterial.color.copy(uniforms.uHot.value);
      panelMaterial.color.set(p.dark ? "#2f9dff" : "#1f7fd6");
      rings.forEach(({ material }) => material.color.copy(p.ink));
    },
    dispose() {
      trash.forEach((x) => x.dispose());
    },
  };
}
