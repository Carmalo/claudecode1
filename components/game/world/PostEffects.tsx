"use client";

import { Bloom, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { QUALITY } from "@/lib/game/constants";
import type { QualityTier } from "@/lib/game/constants";

export function PostEffects({ quality }: { quality: QualityTier }) {
  const q = QUALITY[quality];
  if (!q.post) return null;
  return (
    <EffectComposer multisampling={0}>
      {q.ao ? <N8AO aoRadius={2.5} distanceFalloff={1} intensity={3} quality="medium" halfRes /> : <></>}
      <Bloom luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur intensity={0.7} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <SMAA />
      <Vignette eskil={false} offset={0.25} darkness={0.6} />
      <Noise opacity={0.03} />
    </EffectComposer>
  );
}
