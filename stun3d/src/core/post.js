// Shared post-processing: one composer for the whole site.
// RenderPass (scene/camera swapped to the active section) -> UnrealBloom -> Output (tone map + sRGB) -> Final (transition zoom-blur, warp, vignette, grain).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const BLOOM_DEFAULT = { strength: 0.9, radius: 0.55, threshold: 0.2 };

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uFade: { value: 0 },      // 0..1 section transition amount
    uWarp: { value: 0 },      // 0..1 hyperspace easter egg
    uAspect: { value: 1 },
    uGrain: { value: 0.05 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uFade, uWarp, uAspect, uGrain;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vec2(0.5);
      vec2 dir = vUv - c;
      float strength = uFade * 0.18 + uWarp * 0.55;
      vec3 col = vec3(0.0);
      const int N = 12;
      for (int i = 0; i < N; i++) {
        float s = 1.0 - strength * (float(i) / float(N));
        vec2 uv = c + dir * s;
        // slight chromatic split that grows with motion
        float ca = 0.004 * (strength + 0.15);
        col.r += texture2D(tDiffuse, uv + dir * ca).r;
        col.g += texture2D(tDiffuse, uv).g;
        col.b += texture2D(tDiffuse, uv - dir * ca).b;
      }
      col /= float(N);
      // warp flash + cool tint
      float r = length(dir * vec2(uAspect, 1.0));
      col += vec3(0.55, 0.8, 1.0) * uWarp * uWarp * (0.6 - r * 0.5);
      // transition dip
      col *= 1.0 - uFade * 0.85;
      // vignette
      col *= smoothstep(1.15, 0.25, r);
      // grain
      col += (hash(vUv * 1000.0 + fract(uTime)) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createPost(renderer, w, h) {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), BLOOM_DEFAULT.strength, BLOOM_DEFAULT.radius, BLOOM_DEFAULT.threshold);
  const output = new OutputPass();
  const final = new ShaderPass(FinalShader);
  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(output);
  composer.addPass(final);

  return {
    composer, renderPass, bloom, final,
    setBloom(b = {}) {
      const v = { ...BLOOM_DEFAULT, ...b };
      bloom.strength = v.strength; bloom.radius = v.radius; bloom.threshold = v.threshold;
    },
    setSize(w, h, pr, quality) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      // low quality: bloom at half resolution
      if (quality === 'low') bloom.setSize(Math.floor(w * pr * 0.5), Math.floor(h * pr * 0.5));
      final.uniforms.uAspect.value = w / h;
    },
    render(scene, camera, dt) {
      renderPass.scene = scene;
      renderPass.camera = camera;
      composer.render(dt);
    },
  };
}
