import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  Shape,
  SphereGeometry,
  Vector3,
  type Material,
} from "three";
import geo from "@/content/cairo-geo.json";
import type { SceneHandle } from "./stage";

type LngLat = number[];

const SCALE = 60;
const CENTER = [31.235, 30.01];
const KX = Math.cos((CENTER[1] * Math.PI) / 180) * SCALE;

/** Local equirectangular projection: x is east, -z is north. */
const project = ([lng, lat]: LngLat, y = 0) =>
  new Vector3((lng - CENTER[0]) * KX, y, -(lat - CENTER[1]) * SCALE);

/** Timeline scene: Greater Cairo from Natural Earth data, with a camera that flies between workplaces. */
export function createCairo(stops: LngLat[]): SceneHandle & {
  goTo(index: number): void;
  /** Screen position (0..1) of the active pin's head, for the HTML label. */
  onLabel(cb: (x: number, y: number) => void): void;
} {
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 200);
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);

  const basic = (opacity = 1) =>
    keep(new MeshBasicMaterial({ transparent: opacity < 1, opacity, side: DoubleSide }));
  const lineMaterial = (opacity: number) =>
    keep(new LineBasicMaterial({ transparent: true, opacity }));

  const segments = (lines: LngLat[][], y: number, material: Material) => {
    const out: number[] = [];
    for (const line of lines)
      for (let i = 1; i < line.length; i += 1)
        out.push(...project(line[i - 1], y).toArray(), ...project(line[i], y).toArray());
    const g = keep(new BufferGeometry());
    g.setAttribute("position", new BufferAttribute(new Float32Array(out), 3));
    const mesh = new LineSegments(g, material);
    scene.add(mesh);
    return mesh;
  };

  // Graticule every 0.05 degrees.
  const grid: LngLat[][] = [];
  for (let lng = 30.7; lng <= 31.801; lng += 0.05) grid.push([[lng, 29.6], [lng, 30.45]]);
  for (let lat = 29.6; lat <= 30.451; lat += 0.05) grid.push([[30.7, lat], [31.8, lat]]);
  const gridMaterial = lineMaterial(0.16);
  segments(grid, 0, gridMaterial);

  // Built-up area, raised slightly from the ground.
  const landMaterial = basic();
  const landEdge = lineMaterial(0.55);
  for (const ring of geo.urban) {
    const shape = new Shape();
    ring.forEach((c, i) => {
      const p = project(c);
      if (i) shape.lineTo(p.x, -p.z);
      else shape.moveTo(p.x, -p.z);
    });
    const g = keep(new ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: false }));
    g.rotateX(-Math.PI / 2);
    scene.add(new Mesh(g, landMaterial));
    segments([[...ring, ring[0]]], 0.29, landEdge);
  }

  const roadMaterial = lineMaterial(0.5);
  const railMaterial = lineMaterial(0.28);
  segments(geo.roads, 0.31, roadMaterial);
  segments(geo.rail, 0.31, railMaterial);

  // The Nile, as a smooth ribbon.
  const riverMaterial = basic();
  for (const line of geo.river) {
    const curve = new CatmullRomCurve3(line.map((c) => project(c, 0.33)), false, "centripetal");
    const n = 160;
    const pos = new Float32Array((n + 1) * 6);
    const index: number[] = [];
    const width = line === geo.river[2] ? 0.24 : 0.14;
    for (let i = 0; i <= n; i += 1) {
      const p = curve.getPointAt(i / n);
      const t = curve.getTangentAt(i / n);
      const side = new Vector3(-t.z, 0, t.x).normalize().multiplyScalar(width);
      pos.set([p.x + side.x, p.y, p.z + side.z, p.x - side.x, p.y, p.z - side.z], i * 6);
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = keep(new BufferGeometry());
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setIndex(index);
    scene.add(new Mesh(g, riverMaterial));
  }

  // Pins.
  const stem = keep(new CylinderGeometry(0.05, 0.05, 1, 8));
  stem.translate(0, 0.5, 0);
  const head = keep(new SphereGeometry(0.27, 20, 14));
  const ringGeometry = keep(new RingGeometry(0.9, 1, 48));
  ringGeometry.rotateX(-Math.PI / 2);

  const pins = stops.map((stop) => {
    const group = new Group();
    group.position.copy(project(stop, 0.3));
    const solid = basic(0.999);
    const pulse = keep(new MeshBasicMaterial({ transparent: true, side: DoubleSide, depthWrite: false }));
    const stemMesh = new Mesh(stem, solid);
    const headMesh = new Mesh(head, solid);
    const ringMesh = new Mesh(ringGeometry, pulse);
    ringMesh.position.y = 0.04;
    group.add(stemMesh, headMesh, ringMesh);
    scene.add(group);
    return { group, solid, pulse, stemMesh, headMesh, ringMesh, power: 0 };
  });

  // The path travelled between stops, drawn up to the current one.
  const routeMaterial = keep(new MeshBasicMaterial({ transparent: true, opacity: 0.95 }));
  const bead = keep(new SphereGeometry(0.075, 8, 6));
  const route: { mesh: Mesh; at: number }[] = [];
  for (let i = 1; i < stops.length; i += 1) {
    const a = project(stops[i - 1], 0.4);
    const b = project(stops[i], 0.4);
    const length = a.distanceTo(b);
    if (length < 0.1) continue;
    const count = Math.round(length * 3);
    for (let k = 1; k < count; k += 1) {
      const t = k / count;
      const mesh = new Mesh(bead, routeMaterial);
      mesh.position.lerpVectors(a, b, t);
      mesh.position.y += Math.sin(t * Math.PI) * length * 0.16;
      scene.add(mesh);
      route.push({ mesh, at: i - 1 + t });
    }
  }

  let active = 0;
  let travelled = 0;
  let aspect = 1;
  const focus = project(stops[0]);
  const target = new Vector3();
  const labelPoint = new Vector3();
  let label: ((x: number, y: number) => void) | undefined;
  const pinInk = new Color();
  const pinMuted = new Color();

  return {
    scene,
    camera,
    goTo(index) {
      active = Math.max(0, Math.min(stops.length - 1, index));
    },
    onLabel(cb) {
      label = cb;
    },
    update(time, dt) {
      const k = 1 - Math.exp(-dt * 2.4);
      target.copy(project(stops[active]));
      focus.lerp(target, k);
      travelled += (active - travelled) * (1 - Math.exp(-dt * 3));
      if (Math.abs(active - travelled) < 0.004) travelled = active;

      // Rise and widen while flying, then settle over the stop.
      const away = Math.min(1, focus.distanceTo(target) / 6);
      const angle = Math.sin(time * 0.12) * 0.22 + 0.25;
      const radius = (aspect < 1 ? 19 : 16) + away * 5;
      camera.position.set(
        focus.x + Math.sin(angle) * radius * 0.8,
        11.5 + away * 5,
        focus.z + Math.cos(angle) * radius,
      );
      camera.lookAt(focus.x, 0.6, focus.z - 1);

      pins.forEach((pin, i) => {
        const samePlace = pin.group.position.distanceTo(pins[active].group.position) < 0.05;
        const on = i === active ? 1 : 0;
        pin.power += (on - pin.power) * k;
        pin.group.visible = i === active || !samePlace;
        const height = 0.7 + pin.power * 1.5;
        pin.stemMesh.scale.y = height;
        pin.headMesh.position.y = height;
        pin.headMesh.scale.setScalar(0.65 + pin.power * 0.6);
        pin.solid.color.lerpColors(pinMuted, pinInk, 0.25 + pin.power * 0.75);
        const wave = (time * 0.55) % 1;
        pin.pulse.color.copy(pinInk);
        pin.ringMesh.scale.setScalar(0.2 + wave * 1.7);
        pin.pulse.opacity = (1 - wave) * pin.power * 0.9;
      });
      for (const r of route) r.mesh.visible = r.at <= travelled;

      if (label) {
        camera.updateMatrixWorld();
        labelPoint.copy(pins[active].group.position);
        labelPoint.y += 0.7 + pins[active].power * 1.5 + 0.35;
        labelPoint.project(camera);
        label(labelPoint.x * 0.5 + 0.5, 0.5 - labelPoint.y * 0.5);
      }
    },
    resize(w, h) {
      aspect = w / h;
    },
    setTheme(p) {
      scene.background = p.bg;
      gridMaterial.color.copy(p.ink);
      landEdge.color.copy(p.ink);
      roadMaterial.color.copy(p.ink);
      railMaterial.color.copy(p.ink);
      landMaterial.color.copy(p.bg).lerp(p.ink, p.dark ? 0.018 : 0.16);
      riverMaterial.color.set(p.dark ? "#2f9dff" : "#1f7fd6");
      pinInk.copy(p.ink);
      pinMuted.copy(p.muted);
      routeMaterial.color.copy(p.ink);
    },
    dispose() {
      trash.forEach((x) => x.dispose());
    },
  };
}
