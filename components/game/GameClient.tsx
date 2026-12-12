"use client";

import dynamic from "next/dynamic";

export const GameClient = dynamic(() => import("./GameApp").then((m) => m.GameApp), {
  ssr: false,
  loading: () => (
    <div className="flex h-svh w-full items-center justify-center bg-black font-mono text-sm tracking-widest text-neutral-400">
      LOADING
    </div>
  ),
});
