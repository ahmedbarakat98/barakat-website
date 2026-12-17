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
 * Project slider: the next screenshot floods in along contour levels, the way
 * water fills a relief map. Idle between transitions, so it costs nothing.
 */
export function createReveal(urls: string[]): SceneHandle & {
  /** `start` is the slide to show first, read once the images are in. */
  load(start: () => number): Promise<void>;
  show(index: number): void;
} {
  const scene = new Scene();
  const camera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1);
  const geometry = new PlaneGeometry(1, 1);
  const textures: Texture[] = [];
  const uniforms = {
    uFrom: { value: null as Texture | null },
    uTo: { value: null as Texture | null },
    uFromSize: { value: new Vector2(1, 1) },
    uToSize: { value: new Vector2(1, 1) },
    uBox: { value: new Vector2(1, 1) },
    uProgress: { value: 1 },
    uBrand: { value: new Color() },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFrom, uTo;
      uniform vec2 uFromSize, uToSize, uBox;
      uniform float uProgress;
      uniform vec3 uBrand;
      varying vec2 vUv;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      // object-fit: cover, anchored to the top
      vec2 cover(vec2 uv, vec2 size){
        float box = uBox.x / uBox.y, img = size.x / size.y;
        vec2 s = box > img ? vec2(1.0, img / box) : vec2(box / img, 1.0);
        return vec2((uv.x - 0.5) * s.x + 0.5, 1.0 - (1.0 - uv.y) * s.y);
      }
      void main(){
        vec2 p = vUv * vec2(uBox.x / uBox.y, 1.0);
        float h = noise(p * 2.6) * 0.65 + noise(p * 6.0 + 4.0) * 0.25 + vUv.x * 0.1;
        float level = uProgress * 1.25 - 0.12;
        float d = level - h;
        float mask = smoothstep(0.0, 0.012, d);
        float push = (1.0 - smoothstep(0.0, 0.25, abs(d))) * 0.03 * sin(uProgress * 3.14159);
        vec3 a = texture2D(uFrom, cover(vUv + vec2(push, 0.0), uFromSize)).rgb;
        vec3 b = texture2D(uTo, cover(vUv - vec2(push, 0.0), uToSize)).rgb;
        vec3 c = mix(a, b, mask);
        // contour lines at and just behind the waterline
        float w = fwidth(h) * 1.3;
        float lines = 0.0;
        for (int i = 0; i < 4; i++) {
          float o = float(i) * 0.045;
          lines = max(lines, (1.0 - smoothstep(0.0, w, abs(d - o))) * (1.0 - float(i) * 0.25));
        }
        lines *= smoothstep(0.0, 0.08, uProgress) * (1.0 - smoothstep(0.85, 1.0, uProgress));
        gl_FragColor = vec4(mix(c, uBrand, lines), 1.0);
      }`,
  });
  scene.add(new Mesh(geometry, material));

  let current = 0;
  let playing = false;

  const size = (t: Texture) => {
    const image = t.image as HTMLImageElement;
    return [image.width, image.height] as const;
  };

  return {
    scene,
    camera,
    async load(start) {
      const loader = new TextureLoader();
      const loaded = await Promise.all(urls.map((u) => loader.loadAsync(u)));
      for (const t of loaded) {
        t.colorSpace = NoColorSpace; // pass sRGB values straight through
        t.minFilter = LinearFilter;
        t.generateMipmaps = false;
        textures.push(t);
      }
      current = start();
      uniforms.uFrom.value = uniforms.uTo.value = textures[current];
      uniforms.uFromSize.value.set(...size(textures[current]));
      uniforms.uToSize.value.set(...size(textures[current]));
    },
    show(index) {
      if (index === current || !textures[index]) return;
      uniforms.uFrom.value = textures[current];
      uniforms.uFromSize.value.set(...size(textures[current]));
      uniforms.uTo.value = textures[index];
      uniforms.uToSize.value.set(...size(textures[index]));
      uniforms.uProgress.value = 0;
      current = index;
      playing = true;
    },
    update(_time, dt) {
      if (!playing) return;
      uniforms.uProgress.value = Math.min(1, uniforms.uProgress.value + dt / 1.1);
      if (uniforms.uProgress.value === 1) playing = false;
    },
    busy: () => playing,
    resize(w, h) {
      uniforms.uBox.value.set(w, h);
    },
    setTheme(p) {
      uniforms.uBrand.value.setStyle(`#${p.brand.getHexString()}`, "srgb-linear");
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      textures.forEach((t) => t.dispose());
    },
  };
}
