import type { Metadata, Viewport } from "next"
import { GameClient } from "@/components/game/GameClient"

export const metadata: Metadata = {
  title: "Drone Siege",
  description: "A first-person city shooter against waves of hostile drones. Play in 3D, top-down 2D, or VR.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "black",
}

export default function Page() {
  return (
    <main className="h-svh w-full overflow-hidden bg-black">
      <GameClient />
    </main>
  )
}
