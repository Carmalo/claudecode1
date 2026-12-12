// STUB for section "city". Owned by the city builder. Replace freely; keep the export signature.
// Read /CONTRACT.md for everything ctx provides and what you must return.
// Goal: procedural infinite neon city or terrain flythrough, steer with drag/tilt, day/night toggle.
import './city.css';

export function createSection(ctx) {
  const { THREE, camera } = ctx;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x04050c, 0.04);

  const mesh = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x39f0c8, emissive: 0x39f0c8, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.2, flatShading: true }),
  );
  scene.add(mesh);
  scene.add(new THREE.AmbientLight(0x6070a0, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(3, 4, 5);
  scene.add(key);

  camera.position.set(0, 0, 6);

  return {
    scene,
    bloom: { strength: 0.8, radius: 0.5, threshold: 0.2 },
    update(dt, t, state) {
      const motion = state.reducedMotion ? 0.2 : 1;
      mesh.rotation.x += dt * 0.4 * motion;
      mesh.rotation.y += dt * (0.6 + state.pointer.x) * motion;
      mesh.scale.setScalar((0.6 + 0.4 * state.enter) * (1 + state.audioLevel * 0.5));
      camera.position.z = 6 - state.progress * 2;
    },
    onEnter() {},
    onExit() {},
    dispose() { ctx.utils.disposeObject(scene); },
  };
}
