import { useEffect } from 'react'
import { Experience } from './scene/Experience'
import { UI } from './components/UI'
import { engine } from './game/engine'
import { audio } from './game/audio'
import { SceneBoundary } from './components/GraphicsFallback'

export default function App() {
  useEffect(() => {
    engine.soundHandler = name => audio.play(name)
    const preventMenu = (event: Event) => event.preventDefault()
    document.addEventListener('contextmenu', preventMenu)
    return () => document.removeEventListener('contextmenu', preventMenu)
  }, [])

  return <main className="relative h-[100dvh] w-full overflow-hidden bg-[#101c20]">
    <div className="absolute inset-0"><SceneBoundary><Experience /></SceneBoundary></div>
    <div className="vignette pointer-events-none absolute inset-0" />
    <UI />
  </main>
}
