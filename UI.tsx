import { useEffect, useState } from 'react'
import {
  ArrowRight, BookOpen, ChevronRight, CircleHelp, Clock3, Eye,
  Flower2, Focus, Gamepad2, Headset, Heart, Home, Lightbulb, LockKeyhole,
  Maximize2, MoonStar, MousePointer2, Orbit, Pause, Play, Power, RotateCcw,
  Snowflake, Sparkles, Sun, Swords, Volume2, VolumeX, X, Zap,
} from 'lucide-react'
import { engine, type Lens } from '../game/engine'
import { useEngineSnapshot } from '../game/useEngine'
import { audio } from '../game/audio'
import { xrStore } from '../scene/Experience'

const chapterCopy = [
  {
    eyebrow: 'CHAPTER I COMPLETE', title: 'The world answers.',
    body: 'Wherever your light rests, the ordinary desk becomes a little more impossible. But the new lights have attracted things that live between shadows.',
    unlock: 'Focus lens', detail: 'A narrow beam no longer grows much — but it breaks shadow flesh and interrupts attacks.',
  },
  {
    eyebrow: 'CHAPTER II COMPLETE', title: 'The night notices you.',
    body: 'Eight small lights burn against the dark. Above them, an eclipse unfolds into a face. The Night Collector has come to put every wonder back to sleep.',
    unlock: 'Aurora lens', detail: 'A balanced growing beam whose light arcs into a second nearby shadow. Powerful, but hungry for charge.',
  },
]

function IconButton({ label, onClick, children, active = false }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return <button aria-label={label} title={label} onClick={onClick} className={`grid h-10 w-10 place-items-center rounded-full border backdrop-blur-md transition ${active ? 'border-amber-200/50 bg-amber-100/15 text-amber-100' : 'border-white/10 bg-slate-950/35 text-slate-300 hover:border-white/25 hover:bg-slate-900/65 hover:text-white'}`}>{children}</button>
}

function Meter({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: 'gold' | 'teal' }) {
  return <div className="w-32 sm:w-44 md:w-52">
    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.18em] text-slate-300">
      <span className="flex items-center gap-1.5">{icon}{label}</span><span className="tabular-nums text-white">{Math.ceil(value)}%</span>
    </div>
    <div className="h-1.5 overflow-hidden rounded-full bg-white/10 ring-1 ring-inset ring-white/5">
      <div className={`h-full rounded-full transition-[width] duration-150 ${tone === 'gold' ? 'bg-amber-200 shadow-[0_0_12px_rgba(253,230,138,.45)]' : 'bg-teal-300 shadow-[0_0_12px_rgba(94,234,212,.35)]'}`} style={{ width: `${Math.max(0, value)}%` }} />
    </div>
  </div>
}

const lensData: Array<{ id: Lens; name: string; icon: React.ReactNode; key: string; description: string }> = [
  { id: 'bloom', name: 'Bloom', icon: <Flower2 size={17} />, key: '1', description: 'Grow & mend' },
  { id: 'focus', name: 'Focus', icon: <Focus size={17} />, key: '2', description: 'Banish & interrupt' },
  { id: 'aurora', name: 'Aurora', icon: <Orbit size={17} />, key: '3', description: 'Chain light' },
]

function LensSelector() {
  const snapshot = useEngineSnapshot()
  return <div className="pointer-events-auto flex items-end gap-1.5 rounded-2xl border border-white/10 bg-slate-950/50 p-1.5 shadow-2xl backdrop-blur-xl">
    {lensData.map((lens, index) => {
      const locked = index > snapshot.unlockedLens
      const active = snapshot.lens === lens.id
      return <button key={lens.id} disabled={locked} onClick={() => engine.setLens(lens.id)} className={`group relative min-w-[78px] rounded-xl px-3 py-2.5 text-left transition sm:min-w-[108px] ${active ? lens.id === 'bloom' ? 'bg-amber-100 text-amber-950' : lens.id === 'focus' ? 'bg-cyan-100 text-cyan-950' : 'bg-violet-200 text-violet-950' : locked ? 'cursor-not-allowed text-slate-600' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
        <div className="flex items-center justify-between gap-3">{locked ? <LockKeyhole size={15} /> : lens.icon}<span className={`text-[9px] font-bold ${active ? 'opacity-50' : 'opacity-35'}`}>{lens.key}</span></div>
        <div className="mt-1 text-xs font-semibold">{lens.name}</div>
        <div className={`mt-0.5 hidden text-[9px] sm:block ${active ? 'opacity-65' : 'opacity-50'}`}>{locked ? 'Locked' : lens.description}</div>
      </button>
    })}
  </div>
}

function Intro({ onHelp }: { onHelp: () => void }) {
  const snapshot = useEngineSnapshot()
  const [xrSupport, setXrSupport] = useState<'checking' | 'supported' | 'unsupported'>('checking')
  const [xrError, setXrError] = useState('')
  useEffect(() => {
    let alive = true
    if (!navigator.xr) { setXrSupport('unsupported'); return }
    navigator.xr.isSessionSupported('immersive-vr').then(supported => { if (alive) setXrSupport(supported ? 'supported' : 'unsupported') }).catch(() => { if (alive) setXrSupport('unsupported') })
    return () => { alive = false }
  }, [])
  const enterVR = async () => {
    setXrError('')
    try {
      await audio.resume()
      engine.startStory()
      await xrStore.enterVR()
    } catch (error) {
      setXrError(error instanceof Error ? error.message : 'The immersive session could not start. Desktop mode is still available.')
    }
  }
  return <div className="pointer-events-auto absolute inset-0 overflow-y-auto bg-[linear-gradient(90deg,rgba(6,15,18,.94)_0%,rgba(6,15,18,.76)_43%,rgba(6,15,18,.08)_78%)]">
    <div className="flex min-h-full w-full items-center px-6 py-8 sm:px-12 lg:px-20">
      <div className="w-full max-w-xl">
        <div className="mb-7 flex items-center gap-3 text-[10px] font-semibold tracking-[0.24em] text-teal-200/80">
          <Snowflake size={14} /><span>A SEASON OF WONDER</span><span className="h-px w-8 bg-teal-200/30" /><span className="text-slate-400">WEBXR</span>
        </div>
        <div className="mb-4 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-amber-100/65"><Lightbulb size={15} /> An ordinary desk lamp</div>
        <h1 className="max-w-lg font-serif text-5xl leading-[0.98] tracking-[-0.04em] text-[#f1eee1] sm:text-6xl lg:text-7xl">The Last<br /><em className="font-normal text-amber-100">Lightkeeper</em></h1>
        <p className="mt-6 max-w-md text-base leading-7 text-slate-300">Turn it on, and the desk becomes a living winter cosmos. Grow its small wonders with light. Protect them when the dark grows curious.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button onClick={async () => { await audio.resume(); engine.startStory() }} className="group flex items-center justify-center gap-3 rounded-full bg-amber-100 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_8px_35px_rgba(253,230,138,.16)] transition hover:bg-white hover:shadow-[0_8px_40px_rgba(253,230,138,.28)]">
            <Power size={17} /> Turn on the light <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </button>
          <button onClick={enterVR} disabled={xrSupport === 'unsupported'} className="flex items-center justify-center gap-2.5 rounded-full border border-teal-200/25 bg-teal-100/5 px-5 py-3.5 text-sm font-medium text-teal-100 backdrop-blur-md transition hover:border-teal-200/50 hover:bg-teal-100/10 disabled:cursor-not-allowed disabled:opacity-40">
            <Headset size={18} /> {xrSupport === 'checking' ? 'Checking WebXR…' : xrSupport === 'supported' ? 'Enter immersive VR' : 'VR not detected'}
          </button>
        </div>
        {xrError && <p className="mt-3 max-w-md text-xs leading-5 text-rose-200">{xrError}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5"><MousePointer2 size={13} /> Move to aim</span>
          <span className="flex items-center gap-1.5"><Zap size={13} /> Hold click or Space to shine</span>
          <button onClick={onHelp} className="flex items-center gap-1.5 text-slate-300 underline decoration-white/20 underline-offset-4 hover:text-white"><BookOpen size={13} /> Field guide</button>
        </div>
        <div className="mt-8 flex items-center gap-4 border-t border-white/10 pt-5">
          <button disabled={!snapshot.storyCompleted} onClick={async () => { await audio.resume(); engine.startEndless() }} className="flex items-center gap-2 text-xs font-medium text-slate-300 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-35">
            {snapshot.storyCompleted ? <MoonStar size={15} /> : <LockKeyhole size={14} />} Endless Night
          </button>
          <span className="text-[10px] text-slate-500">{snapshot.storyCompleted ? `Best wonder ${snapshot.endlessBest.toLocaleString()}` : 'Complete the story to unlock'}</span>
        </div>
      </div>
    </div>
    <div className="pointer-events-none absolute bottom-6 right-8 hidden max-w-[230px] text-right text-[10px] leading-5 tracking-[0.14em] text-white/30 lg:block">A HAND-HELD UNIVERSE<br />THREE CHAPTERS · THREE LENSES<br />ONE ORDINARY SWITCH</div>
  </div>
}

function Help({ onClose }: { onClose: () => void }) {
  return <div className="pointer-events-auto absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-lg" role="dialog" aria-modal="true" aria-label="Field guide">
    <div className="my-auto w-full max-w-3xl rounded-3xl border border-white/10 bg-[#101e22] p-6 shadow-2xl sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div><div className="text-[10px] font-semibold tracking-[0.2em] text-teal-200">LIGHTKEEPER’S FIELD GUIDE</div><h2 className="mt-2 font-serif text-3xl text-slate-100">Light changes what it touches.</h2></div>
        <IconButton label="Close field guide" onClick={onClose}><X size={18} /></IconButton>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-100"><MousePointer2 size={16} /> Desktop controls</h3>
          <dl className="mt-4 space-y-3 text-xs leading-5 text-slate-300">
            <div className="flex justify-between gap-4"><dt>Aim the lamp</dt><dd className="text-right text-slate-400">Move mouse</dd></div>
            <div className="flex justify-between gap-4"><dt>Shine / release to recharge</dt><dd className="text-right text-slate-400">Hold click or Space</dd></div>
            <div className="flex justify-between gap-4"><dt>Change lens</dt><dd className="text-right text-slate-400">1, 2, 3 or Q</dd></div>
            <div className="flex justify-between gap-4"><dt>Adjust beam focus</dt><dd className="text-right text-slate-400">Mouse wheel or slider</dd></div>
            <div className="flex justify-between gap-4"><dt>Pause</dt><dd className="text-right text-slate-400">P or Escape</dd></div>
          </dl>
          <h3 className="mt-6 flex items-center gap-2 text-sm font-semibold text-teal-100"><Gamepad2 size={16} /> Immersive controls</h3>
          <p className="mt-3 text-xs leading-5 text-slate-400">Point either controller at the desk. Hold the trigger to shine, squeeze to cycle lenses, and move the thumbstick vertically to tighten the beam. Hand pinch/select also shines.</p>
        </section>
        <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-violet-100"><Eye size={16} /> Know the shadows</h3>
          <ul className="mt-4 space-y-4 text-xs leading-5 text-slate-400">
            <li><strong className="mb-0.5 block font-medium text-slate-200">Gloam moths</strong>Seek the nearest living wonder and drink its health. Broad Bloom light slows them; Focus destroys them.</li>
            <li><strong className="mb-0.5 block font-medium text-slate-200">Siphons</strong>Orbit their target and charge a visible pink link. Deal enough focused damage before the ring closes to interrupt the drain.</li>
            <li><strong className="mb-0.5 block font-medium text-slate-200">Gloam stalkers</strong>Almost invisible outside broad light, armored while prowling, and drawn to your aim. Their shell opens during a pounce.</li>
            <li><strong className="mb-0.5 block font-medium text-slate-200">The Night Collector</strong>Snuff rings mark a targeted wonder. Eclipse pulses drain your lamp. Damage the Collector during either warning to stun it.</li>
          </ul>
        </section>
      </div>
      <div className="mt-5 flex items-start gap-3 rounded-xl bg-amber-100/5 p-4 text-xs leading-5 text-amber-100/70"><Sparkles size={16} className="mt-0.5 shrink-0" /> Release the beam whenever the lamp runs low. Sleeping wonders keep their growth, so brief moments of darkness are safe. If a living wonder goes dark, you can grow it back.</div>
    </div>
  </div>
}

function ChapterComplete() {
  const snapshot = useEngineSnapshot()
  const copy = chapterCopy[snapshot.chapter]
  if (!copy) return null
  return <div className="pointer-events-auto absolute inset-0 grid place-items-center bg-slate-950/55 p-5 backdrop-blur-sm">
    <div className="w-full max-w-lg rounded-3xl border border-amber-100/15 bg-[#112125]/95 p-7 text-center shadow-2xl sm:p-9">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-amber-100/25 bg-amber-100/10 text-amber-100">{snapshot.chapter === 0 ? <Focus size={22} /> : <Orbit size={22} />}</div>
      <div className="mt-5 text-[10px] font-semibold tracking-[0.24em] text-teal-200">{copy.eyebrow}</div>
      <h2 className="mt-2 font-serif text-4xl text-slate-100">{copy.title}</h2>
      <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-400">{copy.body}</p>
      <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.04] p-4 text-left">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-100"><Sparkles size={14} /> NEW LENS · {copy.unlock.toUpperCase()}</div>
        <p className="mt-2 text-xs leading-5 text-slate-400">{copy.detail}</p>
      </div>
      <button onClick={() => engine.continueStory()} className="mt-7 inline-flex items-center gap-2 rounded-full bg-amber-100 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-white">Continue <ChevronRight size={16} /></button>
    </div>
  </div>
}

function PauseMenu({ onHelp }: { onHelp: () => void }) {
  return <div className="pointer-events-auto absolute inset-0 grid place-items-center bg-slate-950/65 p-5 backdrop-blur-md">
    <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#102025] p-7 text-center shadow-2xl">
      <Pause className="mx-auto text-teal-200" size={24} /><h2 className="mt-3 font-serif text-3xl text-slate-100">The light is resting.</h2><p className="mt-2 text-xs text-slate-400">The little world is paused.</p>
      <div className="mt-6 space-y-2">
        <button onClick={() => engine.setPaused(false)} className="flex w-full items-center justify-center gap-2 rounded-full bg-teal-100 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-white"><Play size={16} /> Resume</button>
        <button onClick={onHelp} className="flex w-full items-center justify-center gap-2 rounded-full border border-white/10 px-5 py-3 text-xs text-slate-300 hover:bg-white/5"><BookOpen size={15} /> Field guide</button>
        <button onClick={() => engine.retryChapter()} className="flex w-full items-center justify-center gap-2 rounded-full border border-white/10 px-5 py-3 text-xs text-slate-300 hover:bg-white/5"><RotateCcw size={15} /> Restart chapter</button>
        <button onClick={() => engine.returnToIntro()} className="flex w-full items-center justify-center gap-2 px-5 py-2 text-xs text-slate-500 hover:text-white"><Home size={14} /> Return to title</button>
      </div>
    </div>
  </div>
}

function Ending() {
  const snapshot = useEngineSnapshot()
  const victory = snapshot.phase === 'victory'
  const minutes = Math.floor(snapshot.totalTime / 60)
  const seconds = Math.floor(snapshot.totalTime % 60)
  return <div className="pointer-events-auto absolute inset-0 grid place-items-center overflow-y-auto bg-slate-950/65 p-5 backdrop-blur-md">
    <div className="my-auto w-full max-w-lg rounded-3xl border border-white/10 bg-[#102025]/95 p-8 text-center shadow-2xl">
      <div className={`mx-auto grid h-14 w-14 place-items-center rounded-full border ${victory ? 'border-amber-100/25 bg-amber-100/10 text-amber-100' : 'border-rose-200/20 bg-rose-100/5 text-rose-200'}`}>{victory ? <Sun size={26} /> : <MoonStar size={25} />}</div>
      <div className="mt-5 text-[10px] font-semibold tracking-[0.22em] text-teal-200">{victory ? 'A SEASON OF WONDER, RESTORED' : snapshot.mode === 'endless' ? `ENDLESS NIGHT · WAVE ${snapshot.wave}` : 'THE LIGHT WENT OUT'}</div>
      <h2 className="mt-2 font-serif text-4xl text-slate-100">{victory ? 'Morning, in miniature.' : 'The dark got curious.'}</h2>
      <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-400">{victory ? 'The Collector unfolds into a flock of pale moths. On an ordinary desk, ten tiny lights welcome the dawn. Endless Night is now unlocked.' : snapshot.mode === 'endless' ? `You kept a universe alight for ${Math.floor(snapshot.chapterTime)} seconds. Every fallen light can be kindled again.` : 'A world can be relit. Return to this chapter with every lens you earned and try a different rhythm of growth and focus.'}</p>
      <div className="mt-6 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-white/[0.04] p-3"><Sparkles size={14} className="mx-auto text-amber-100" /><div className="mt-1.5 text-lg font-semibold tabular-nums text-white">{Math.floor(snapshot.wonder).toLocaleString()}</div><div className="text-[9px] tracking-wider text-slate-500">WONDER</div></div>
        <div className="rounded-xl bg-white/[0.04] p-3"><Swords size={14} className="mx-auto text-violet-200" /><div className="mt-1.5 text-lg font-semibold tabular-nums text-white">{snapshot.kills}</div><div className="text-[9px] tracking-wider text-slate-500">BANISHED</div></div>
        <div className="rounded-xl bg-white/[0.04] p-3"><Clock3 size={14} className="mx-auto text-teal-200" /><div className="mt-1.5 text-lg font-semibold tabular-nums text-white">{minutes}:{String(seconds).padStart(2, '0')}</div><div className="text-[9px] tracking-wider text-slate-500">TIME</div></div>
      </div>
      <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
        {victory ? <button onClick={() => engine.startEndless()} className="inline-flex items-center justify-center gap-2 rounded-full bg-violet-200 px-5 py-3 text-sm font-semibold text-violet-950 hover:bg-white"><MoonStar size={16} /> Enter Endless Night</button> : <button onClick={() => engine.retryChapter()} className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-100 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-white"><RotateCcw size={16} /> Relight this chapter</button>}
        <button onClick={() => engine.startStory()} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 px-5 py-3 text-xs text-slate-300 hover:bg-white/5"><RotateCcw size={14} /> Replay story</button>
        <button onClick={() => engine.returnToIntro()} className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-xs text-slate-500 hover:text-white"><Home size={14} /> Title</button>
      </div>
    </div>
  </div>
}

export function UI() {
  const snapshot = useEngineSnapshot()
  const [help, setHelp] = useState(false)
  const [muted, setMuted] = useState(audio.muted)
  const openHelp = () => { if (snapshot.phase === 'playing') engine.setPaused(true); setHelp(true) }
  const toggleMute = async () => { await audio.resume(); const next = !muted; audio.setMuted(next); setMuted(next) }
  const fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen().catch(() => {}) }
  const boss = snapshot.boss
  const bossValue = boss ? boss.shield > 0 ? boss.shield / boss.maxShield * 100 : boss.hp / boss.maxHp * 100 : 0
  return <div className="pointer-events-none absolute inset-0 select-none text-white">
    {snapshot.phase === 'intro' && <Intro onHelp={openHelp} />}
    {snapshot.phase !== 'intro' && <>
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="max-w-[60vw] rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3 backdrop-blur-lg sm:max-w-lg">
          <div className="flex items-center gap-2 text-[9px] font-semibold tracking-[0.2em] text-teal-200"><span>{snapshot.mode === 'endless' ? 'ENDLESS MODE' : `CHAPTER ${snapshot.chapter + 1} / III`}</span><span className="h-px w-4 bg-white/20" /><span className="text-slate-300">{engine.chapterName.toUpperCase()}</span></div>
          <div className="mt-1.5 text-xs leading-5 text-slate-200 sm:text-sm">{engine.objective}</div>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <IconButton label={muted ? 'Unmute sound' : 'Mute sound'} onClick={toggleMute}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</IconButton>
          <IconButton label="Field guide" onClick={openHelp}><CircleHelp size={17} /></IconButton>
          <IconButton label="Toggle fullscreen" onClick={fullscreen}><Maximize2 size={16} /></IconButton>
          <IconButton label={snapshot.paused ? 'Resume' : 'Pause'} onClick={() => engine.setPaused(!snapshot.paused)} active={snapshot.paused}>{snapshot.paused ? <Play size={16} /> : <Pause size={16} />}</IconButton>
        </div>
      </div>
      {boss && <div className="absolute left-1/2 top-24 w-[min(88vw,480px)] -translate-x-1/2 rounded-2xl border border-violet-200/15 bg-slate-950/50 p-3 backdrop-blur-lg sm:top-5">
        <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.16em]"><span className="flex items-center gap-2 text-violet-100"><MoonStar size={13} /> THE NIGHT COLLECTOR</span><span className="text-slate-400">{boss.shield > 0 ? 'ECLIPSE SHIELD' : `PHASE ${boss.phase} / 3`}</span></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full transition-[width] duration-150 ${boss.shield > 0 ? 'bg-violet-300' : 'bg-rose-300'}`} style={{ width: `${bossValue}%` }} /></div>
        {boss.attack !== 'none' && <div className="mt-2 flex items-center justify-between text-[10px] font-semibold tracking-wider text-rose-200"><span>{boss.attack === 'snuff' ? 'SNUFF · TARGETED WONDER' : boss.attack === 'pulse' ? 'ECLIPSE PULSE · LAMP DRAIN' : 'SUMMONING SHADOWS'}</span><span>FOCUS TO INTERRUPT</span></div>}
      </div>}
      <div className="absolute bottom-[94px] left-1/2 flex -translate-x-1/2 gap-3 rounded-2xl border border-white/8 bg-slate-950/35 p-3 backdrop-blur-lg md:bottom-5 md:left-5 md:block md:translate-x-0 md:space-y-3">
        <Meter icon={<Zap size={12} />} label="LAMP CHARGE" value={snapshot.energy} tone="gold" />
        <Meter icon={<Heart size={12} />} label="WORLD WARMTH" value={snapshot.warmth} tone="teal" />
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 sm:bottom-5"><LensSelector /></div>
      <div className="absolute bottom-5 right-5 hidden w-48 rounded-2xl border border-white/8 bg-slate-950/35 p-3 backdrop-blur-lg lg:block">
        <div className="flex items-center justify-between text-[9px] font-semibold tracking-[0.16em] text-slate-400"><span>BEAM APERTURE</span><span className="text-slate-200">{Math.round(snapshot.focus * 100)}%</span></div>
        <input aria-label="Beam aperture" className="pointer-events-auto mt-3 w-full accent-teal-200" type="range" min="0" max="1" step="0.01" value={snapshot.focus} onChange={event => engine.setFocus(Number(event.target.value))} />
        <div className="mt-1 flex justify-between text-[9px] text-slate-500"><span>Wide</span><span>Concentrated</span></div>
        <div className="mt-3 flex items-center gap-2 border-t border-white/8 pt-2 text-[10px] text-slate-400"><MousePointer2 size={12} /> Hold to shine · release to recharge</div>
      </div>
      <div className="absolute right-5 top-20 text-right text-[10px] tracking-wider text-white/45"><span className="text-amber-100/80">{Math.floor(snapshot.wonder).toLocaleString()}</span> WONDER<br />{snapshot.mode === 'endless' && <span>WAVE {snapshot.wave} · BEST {snapshot.endlessBest.toLocaleString()}</span>}</div>
      {snapshot.message && <div key={snapshot.messageId} className="message-in absolute left-1/2 top-[22%] max-w-[85vw] -translate-x-1/2 rounded-full border border-white/10 bg-slate-950/55 px-4 py-2 text-center text-xs text-slate-200 shadow-xl backdrop-blur-md">{snapshot.message}</div>}
    </>}
    {snapshot.phase === 'chapterComplete' && <ChapterComplete />}
    {snapshot.paused && snapshot.phase === 'playing' && !help && <PauseMenu onHelp={openHelp} />}
    {(snapshot.phase === 'victory' || snapshot.phase === 'gameover') && <Ending />}
    {help && <Help onClose={() => setHelp(false)} />}
  </div>
}
