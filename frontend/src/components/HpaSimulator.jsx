import { useEffect, useRef, useState } from 'react'
import { Activity, Rocket, Server } from 'lucide-react'

const W = 720, H = 190, PAD = 28

function buildSeries(surge) {
  const pts = []
  for (let t = 0; t <= 40; t++) {
    const base = surge ? Math.min(300 + t * 55, 950) : 240 + Math.sin(t / 4) * 18
    const pods = surge ? (t < 8 ? 2 : t < 16 ? 4 : 8) : 2
    const latency = Math.max(9, base / pods + (surge && pods < 8 && t > 6 ? (t - 6) * 4 : 0))
    pts.push({ t, rps: Math.round(base), p50: latency * 0.55, p95: latency, p99: latency * 1.45, pods })
  }
  return pts
}

export default function HpaSimulator() {
  const [surge, setSurge] = useState(false)
  const [started, setStarted] = useState(false)
  const [tick, setTick] = useState(0)
  const timer = useRef(null)

  useEffect(() => {
    if (!started) return
    timer.current = setInterval(() => setTick((v) => Math.min(v + 1, 40)), 220)
    return () => clearInterval(timer.current)
  }, [started])

  const series = buildSeries(surge)
  const shown = series.slice(0, tick + 1)
  const cur = shown[shown.length - 1] || series[0]
  const maxY = 320

  const path = (key) => shown.map((p, i) => {
    const x = PAD + (p.t / 40) * (W - PAD * 2)
    const y = H - PAD - (Math.min(p[key], maxY) / maxY) * (H - PAD * 2)
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')

  const start = () => { setSurge(true); setStarted(true); setTick(0) }
  const reset = () => { setSurge(false); setStarted(false); setTick(0) }

  return (
    <div className="rounded-2xl border border-line bg-panel p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold text-white"><Activity size={18} className="text-accent" /> Traffic Spike &amp; HPA Autoscaler</h3>
          <p className="mt-1 text-sm text-zinc-400">Hit “Simulate Traffic Surge” — watch RPS ramp, latency spike, then pods scale <span className="font-mono text-white">2 → 4 → 8</span> to pull p95 back under control.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={start} className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-bold text-black transition hover:brightness-110">
            <Rocket size={15} /> Simulate Traffic Surge
          </button>
          <button onClick={reset} className="rounded-full border border-line bg-panel2 px-4 py-2 text-sm font-semibold text-zinc-200">Reset</button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { l: 'Requests / sec', v: cur.rps.toLocaleString() },
          { l: 'p50 latency', v: `${cur.p50.toFixed(0)} ms` },
          { l: 'p95 latency', v: `${cur.p95.toFixed(0)} ms` },
          { l: 'p99 latency', v: `${cur.p99.toFixed(0)} ms` },
        ].map((s) => (
          <div key={s.l} className="rounded-xl bg-panel2 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{s.l}</p>
            <p className="font-mono text-xl font-bold text-white">{s.v}</p>
          </div>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label="Simulated latency curves">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={PAD} x2={W - PAD} y1={H - PAD - f * (H - PAD * 2)} y2={H - PAD - f * (H - PAD * 2)} stroke="#26262B" strokeDasharray="3 4" />
        ))}
        <line x1={PAD} x2={W - PAD} y1={H - PAD - (50 / maxY) * (H - PAD * 2)} y2={H - PAD - (50 / maxY) * (H - PAD * 2)} stroke="#FB7185" strokeDasharray="6 4" strokeWidth="1.5" />
        <text x={W - PAD - 4} y={H - PAD - (50 / maxY) * (H - PAD * 2) - 5} fill="#FB7185" fontSize="11" textAnchor="end" fontFamily="monospace">50ms SLO</text>
        {shown.length > 1 && <>
          <path d={path('p99')} fill="none" stroke="#FB7185" strokeWidth="2" />
          <path d={path('p95')} fill="none" stroke="#FBBF24" strokeWidth="2" />
          <path d={path('p50')} fill="none" stroke="#5EEAD4" strokeWidth="2" />
        </>}
      </svg>
      <div className="flex gap-5 font-mono text-xs text-zinc-400">
        <span><span className="text-teal-300">—</span> p50</span><span><span className="text-amber-400">—</span> p95</span><span><span className="text-rose-400">—</span> p99</span>
        <span className="ml-auto">Simulated client-side (mirrors /metrics histograms)</span>
      </div>

      <div className="mt-5">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-white"><Server size={15} className="text-accent" /> Kubernetes Pods <span className="font-mono text-xs text-zinc-500">HPA min 2 · max 8</span></p>
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: cur.pods }).map((_, i) => (
            <div key={i} className="pod-in flex flex-col items-center gap-1.5 rounded-xl border border-line bg-panel2 px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent"><Server size={20} /></div>
              <span className="font-mono text-[11px] text-zinc-300">pod-{i + 1}</span>
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-zinc-800">
                <span className="block h-full rounded-full bg-accent transition-all" style={{ width: `${surge && cur.pods < 8 ? 92 : 46 + (i % 3) * 9}%` }} />
              </span>
            </div>
          ))}
          {cur.pods < 8 && Array.from({ length: 8 - cur.pods }).map((_, i) => (
            <div key={'e' + i} className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-line px-4 py-3 opacity-35">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-800 text-zinc-500"><Server size={20} /></div>
              <span className="font-mono text-[11px] text-zinc-500">standby</span><span className="h-1.5 w-14" />
            </div>
          ))}
        </div>
        <p className="mt-3 font-mono text-xs text-zinc-500">kubectl: hpa/equilibria-api targetCPUUtilizationPercentage=70 · watch with scripts/load_test.py</p>
      </div>
    </div>
  )
}
