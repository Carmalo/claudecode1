import type { Metadata } from "next"
import { GameClient } from "@/components/game/GameClient"

export const metadata: Metadata = {
  title: "Drone Siege",
  description: "A first-person city shooter against waves of hostile drones. Play in 3D, top-down 2D, or VR.",
}

export default function Page() {
  return (
    <main className="h-svh w-full overflow-hidden bg-black">
      <GameClient />
    </main>
  )
}
