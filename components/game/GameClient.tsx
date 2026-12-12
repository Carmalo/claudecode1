"use client"

import dynamic from "next/dynamic"

const GameApp = dynamic(() => import("./GameApp").then((m) => m.GameApp), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-black font-mono text-sm tracking-widest text-neutral-400">
      LOADING
    </div>
  ),
})

export function GameClient() {
  return <GameApp />
}
