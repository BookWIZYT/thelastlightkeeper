import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, Gauge, RefreshCw } from 'lucide-react'

export function enableCompatibilityMode() {
  try { localStorage.setItem('lightkeeper-compatibility', 'true') } catch {}
  window.location.reload()
}

export function GraphicsMessage({ title, detail, error }: { title: string; detail: string; error?: string }) {
  return <div className="absolute inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#0c181c] p-5 text-white">
    <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-center shadow-2xl">
      <AlertTriangle className="mx-auto text-amber-200" size={28} />
      <h2 className="mt-4 font-serif text-3xl text-slate-100">{title}</h2>
      <p className="mt-3 text-sm leading-6 text-slate-400">{detail}</p>
      {error && <details className="mt-4 rounded-xl bg-black/20 p-3 text-left text-[11px] leading-5 text-slate-500"><summary className="cursor-pointer text-slate-300">Technical details</summary><div className="mt-2 break-words">{error}</div></details>}
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <button onClick={() => window.location.reload()} className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-100 px-5 py-3 text-xs font-semibold text-slate-950 hover:bg-white"><RefreshCw size={15} /> Try again</button>
        <button onClick={enableCompatibilityMode} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 px-5 py-3 text-xs text-slate-300 hover:bg-white/5"><Gauge size={15} /> Compatibility mode</button>
      </div>
      <p className="mt-5 text-[10px] leading-5 text-slate-600">For immersive play, use a current Meta Quest Browser or another WebXR-compatible browser with hardware acceleration enabled.</p>
    </div>
  </div>
}

type BoundaryState = { error: Error | null }

export class SceneBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // The visible diagnostic is intentionally kept in the page rather than only the console.
  }

  render() {
    if (this.state.error) {
      return <GraphicsMessage
        title="The little world couldn’t start."
        detail="The 3D renderer stopped during initialization. Your browser may have disabled WebGL, exhausted its graphics memory, or lost the GPU context."
        error={`${this.state.error.name}: ${this.state.error.message}`}
      />
    }
    return this.props.children
  }
}
