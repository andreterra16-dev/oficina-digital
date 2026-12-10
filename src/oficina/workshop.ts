// The static room: oficina.glb (geometry + flat colours) lit by the baked
// light map (oficina-light.webp). Both come from scripts/blender/oficina.py.
//
// The light map packs four grey bakes — R/G/B = tube fixtures 0..2, A = the
// ambient window light — so this shader can switch every lamp on its own and
// colour each light group with the active theme, all from one texture lookup.
// Materials named EMIT_* are the light sources themselves (tubes, windows,
// neon sign); they skip the light map and glow in the theme's colours.
import {
  Color,
  ImageBitmapLoader,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  type Group,
  type MeshStandardMaterial,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Manifest } from './types';

/** Uniforms shared by every material in the room (one write updates them all). */
export interface RoomUniforms {
  /** On-level (0–1) of tube fixtures 0..2. */
  uLamp: { value: Vector3 };
  uAmbient: { value: number };
  uLampColor: { value: Color };
  uAmbColor: { value: Color };
  uAccent: { value: Color };
  /** Neon sign on-level (0–1). */
  uNeon: { value: number };
  uExposure: { value: number };
  uFogColor: { value: Color };
  /** Fog start/end distance from the camera. */
  uFog: { value: Vector2 };
}

const VERT = /* glsl */ `
varying vec2 vUv;
varying float vDist;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FOG = /* glsl */ `
uniform vec3 uFogColor;
uniform vec2 uFog;
varying float vDist;
vec3 fog(vec3 c) { return mix(c, uFogColor, smoothstep(uFog.x, uFog.y, vDist)); }`;

const LIT_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform sampler2D uLight;
uniform float uScale;
uniform vec3 uLamp;
uniform float uAmbient;
uniform vec3 uLampColor;
uniform vec3 uAmbColor;
uniform float uExposure;
varying vec2 vUv;
${FOG}
void main() {
  vec4 L = texture2D(uLight, vUv);
  L.a = (L.a - 1.0 / 255.0) * (255.0 / 254.0); // see pack_light in oficina.py
  L = L * L * uScale;                            // stored as sqrt(light / scale)
  vec3 light = uLampColor * dot(L.rgb, uLamp) + uAmbColor * (L.a * uAmbient);
  gl_FragColor = vec4(fog(uColor * light * uExposure), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const EMIT_FRAG = /* glsl */ `
uniform vec3 uEmit;
${FOG}
void main() {
  gl_FragColor = vec4(fog(uEmit), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface Workshop {
  root: Group;
  uniforms: RoomUniforms;
  manifest: Manifest;
  /** Recomputes the emitters' colours from the shared uniforms; call once per frame. */
  update(): void;
  dispose(): void;
}

function loadLightMap(url: string): Promise<Texture> {
  // An ImageBitmap decoded with no premultiplication and no colour conversion:
  // the four channels are data, not a picture, and premultiplying by alpha (the
  // ambient bake) would throw away precision in the lamp channels.
  const loader = new ImageBitmapLoader();
  loader.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  return new Promise((resolve, reject) => {
    loader.load(url, (bitmap) => {
      const t = new Texture(bitmap);
      t.flipY = false; // glTF UV convention; ImageBitmaps can't be flipped on upload anyway
      t.colorSpace = NoColorSpace;
      t.generateMipmaps = true;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.needsUpdate = true;
      resolve(t);
    }, undefined, reject);
  });
}

export async function loadWorkshop(assets: string): Promise<Workshop> {
  const manifest = (await fetch(assets + 'oficina.json').then((r) => {
    if (!r.ok) throw new Error(`oficina.json: HTTP ${r.status}`);
    return r.json();
  })) as Manifest;
  const [gltf, light] = await Promise.all([
    new GLTFLoader().loadAsync(assets + 'oficina.glb'),
    loadLightMap(assets + manifest.lightMap.file),
  ]);

  const uniforms: RoomUniforms = {
    uLamp: { value: new Vector3(0, 0, 0) },
    uAmbient: { value: 1 },
    uLampColor: { value: new Color(1, 1, 1) },
    uAmbColor: { value: new Color(1, 1, 1) },
    uAccent: { value: new Color(1, 0.3, 0.1) },
    uNeon: { value: 0 },
    uExposure: { value: 1 },
    uFogColor: { value: new Color(0, 0, 0) },
    uFog: { value: new Vector2(7, 15) },
  };

  /** Emitters and how their colour follows the shared uniforms. */
  const emitters: Array<{ u: { value: Color }; kind: string }> = [];
  const materials: ShaderMaterial[] = [];

  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const src = o.material as MeshStandardMaterial;
    const name = src.name || '';
    let m: ShaderMaterial;
    if (name.startsWith('EMIT_')) {
      const u = { value: new Color() };
      emitters.push({ u, kind: name.slice(5) });
      m = new ShaderMaterial({ uniforms: { ...uniforms, uEmit: u }, vertexShader: VERT, fragmentShader: EMIT_FRAG });
    } else {
      m = new ShaderMaterial({
        uniforms: { ...uniforms, uColor: { value: src.color.clone() }, uLight: { value: light }, uScale: { value: manifest.lightMap.scale } },
        vertexShader: VERT,
        fragmentShader: LIT_FRAG,
      });
    }
    m.name = name;
    materials.push(m);
    src.dispose();
    o.material = m;
    o.matrixAutoUpdate = false; // static: never moves
    o.updateMatrix();
  });

  const update = (): void => {
    const lamp = uniforms.uLamp.value;
    for (const e of emitters) {
      const c = e.u.value;
      if (e.kind.startsWith('tube_')) {
        const on = e.kind === 'tube_0' ? lamp.x : e.kind === 'tube_1' ? lamp.y : lamp.z;
        // A dim grey tube when off, a bright (bloom-catching) one when on.
        c.copy(uniforms.uLampColor.value).multiplyScalar(0.04 + on * 7);
      } else if (e.kind === 'window') {
        c.copy(uniforms.uAmbColor.value).multiplyScalar(0.25 * uniforms.uAmbient.value);
      } else if (e.kind === 'neon') {
        c.copy(uniforms.uAccent.value).multiplyScalar(0.05 + uniforms.uNeon.value * 5);
      }
    }
  };
  update();

  return {
    root: gltf.scene,
    uniforms,
    manifest,
    update,
    dispose(): void {
      gltf.scene.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); });
      materials.forEach((m) => m.dispose());
      light.dispose();
      (light.image as ImageBitmap | undefined)?.close?.();
    },
  };
}
