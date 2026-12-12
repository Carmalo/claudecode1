"use client";

import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { QUALITY } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";

export function PostEffects() {
  const quality = useGameStore((s) => s.quality);
  const q = QUALITY[quality];
  if (!q.post) return null;

  return (
    <EffectComposer multisampling={0} key={q.ao ? "ao" : "noao"}>
      <N8AO aoRadius={3} distanceFalloff={1.2} intensity={3} quality="medium" halfRes enabled={q.ao} />
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.7} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.3} darkness={0.55} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
    </EffectComposer>
  );
}
