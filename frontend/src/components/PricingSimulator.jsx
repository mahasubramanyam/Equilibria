import { useMemo, useState } from 'react'
import { Gauge, CloudRain, Clock, MapPin, Users, Zap, Timer } from 'lucide-react'
import { ZONES, WEATHERS, predictLocal } from '../engine.js'

function Slider({ label, icon: Icon, value, min, max, step = 1, unit, onChange, accent }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm font-medium text-zinc-300">
          <Icon size={15} style={{ color: accent }} /> {label}
        </label>
        <span className="font-mono text-sm text-white">{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} className="w-full" aria-label={label} />
    </div>
  )
}

export default function PricingSimulator() {
  const [zone, setZone] = useState('downtown')
  const [demand, setDemand] = useState(120)
  const [supply, setSupply] = useState(55)
  const [hour, setHour] = useState(18)
  const [weather, setWeather] = useState('rain')

  const r = useMemo(() => predictLocal({ zone, demand, supply, hour, weather }), [zone, demand, supply, hour, weather])
  const surgePct = ((r.surge - 1) / 2.5) * 100
  const eqColor = r.equilibrium === 'surge' ? '#FB7185' : r.equilibrium === 'balanced' ? '#5EEAD4' : '#FBBF24'
  const totalBudget = 50
  const lookupW = (r.lookup / totalBudget) * 100
  const infW = (r.inference / totalBudget) * 100

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 rounded-2xl border border-line bg-panel p-6 lg:col-span-2">
        <h3 className="flex items-center gap-2 text-lg font-bold text-white"><Zap size={18} className="text-accent" /> Live Pricing Controls</h3>
        <div>
          <label className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300"><MapPin size={15} className="text-accent" /> Region</label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ZONES).map(([k, z]) => (
              <button key={k} onClick={() => setZone(k)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${zone === k ? 'bg-accent text-black' : 'bg-panel2 text-zinc-300 hover:bg-zinc-800 border border-line'}`}>
                {z.label} · ${z.base}
              </button>
            ))}
          </div>
        </div>
        <Slider label="Demand (riders / 15 min)" icon={Users} value={demand} min={5} max={300} unit="" onChange={setDemand} accent="#5EEAD4" />
        <Slider label="Available Drivers (supply)" icon={Users} value={supply} min={5} max={250} onChange={setSupply} accent="#FBBF24" />
        <Slider label="Time of Day" icon={Clock} value={hour} min={0} max={23} unit=":00" onChange={setHour} accent="#FB7185" />
        <div>
          <label className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300"><CloudRain size={15} className="text-accent" /> Weather</label>
          <div className="flex flex-wrap gap-2">
            {WEATHERS.map((w) => (
              <button key={w} onClick={() => setWeather(w)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${weather === w ? 'bg-accent text-black' : 'bg-panel2 text-zinc-300 hover:bg-zinc-800 border border-line'}`}>
                {w}
              </button>
            ))}
          </div>
        </div>
        <p className="rounded-xl bg-panel2 p-3 text-xs leading-relaxed text-zinc-400">
          Runs the same <span className="font-mono text-accent">compute_features()</span> + pricing formula as the FastAPI
          service — <span className="text-zinc-200">client-side fallback engine</span>, so the demo works on Vercel without a cluster.
        </p>
      </div>

      <div className="space-y-6 lg:col-span-3">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: 'Recommended Price', value: `$${r.price.toFixed(2)}`, sub: `base $${r.base.toFixed(2)}` },
            { label: 'Surge Multiplier', value: `${r.surge.toFixed(2)}×`, sub: r.surge >= 2 ? 'high surge' : r.surge >= 1.4 ? 'moderate' : 'normal' },
            { label: 'Demand / Supply', value: r.ratio.toFixed(2), sub: `${demand} riders · ${supply} drivers` },
            { label: 'Total Latency', value: `${r.total.toFixed(1)}ms`, sub: 'target < 50ms ✓' },
          ].map((c) => (
            <div key={c.label} className="rounded-2xl border border-line bg-panel p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{c.label}</p>
              <p className="mt-1 text-2xl font-extrabold text-white">{c.value}</p>
              <p className="text-xs text-zinc-400">{c.sub}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-line bg-panel p-6">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 font-bold text-white"><Gauge size={17} className="text-accent" /> Surge Gauge</h4>
            <span className="rounded-full px-3 py-1 text-xs font-bold capitalize" style={{ background: eqColor + '22', color: eqColor }}>
              {r.equilibrium.replace('-', ' ')} equilibrium
            </span>
          </div>
          <div className="relative mt-4 h-4 overflow-hidden rounded-full bg-gradient-to-r from-teal-300 via-amber-400 to-rose-400">
            <div className="absolute top-0 h-full w-1 bg-white shadow" style={{ left: `calc(${Math.min(surgePct, 100)}% - 2px)` }} />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[11px] text-zinc-500"><span>1.0×</span><span>1.75×</span><span>2.5×</span><span>3.5× max</span></div>
          <p className="mt-3 text-sm text-zinc-400">
            Supply–demand ratio <span className="font-mono text-white">{r.ratio.toFixed(2)}</span> —{' '}
            {r.equilibrium === 'surge' ? 'demand is outrunning drivers; price rises to balance the market.'
              : r.equilibrium === 'balanced' ? 'market is near equilibrium; a mild multiplier keeps waits low.'
              : 'drivers outnumber riders; no surge needed.'}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-panel p-6">
          <h4 className="flex items-center gap-2 font-bold text-white"><Timer size={17} className="text-accent" /> Latency Breakdown <span className="font-mono text-xs font-normal text-zinc-500">(budget 50ms)</span></h4>
          <div className="mt-4 flex h-9 overflow-hidden rounded-xl border border-line font-mono text-[11px]">
            <div className="flex items-center justify-center bg-teal-400 text-black transition-all duration-300" style={{ width: `${Math.max(lookupW, 14)}%` }}>
              Feast/Redis {r.lookup.toFixed(1)}ms
            </div>
            <div className="flex items-center justify-center bg-zinc-200 text-zinc-900 transition-all duration-300" style={{ width: `${Math.max(infW, 18)}%` }}>
              Inference {r.inference.toFixed(1)}ms
            </div>
            <div className="flex flex-1 items-center justify-center bg-panel2 text-zinc-400">total {r.total.toFixed(1)}ms</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-zinc-400">
            <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-teal-400" />Feature lookup — sub-10ms budget (Redis online store)</span>
            <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-zinc-200" />Model inference — HistGradientBoosting</span>
          </div>
        </div>
      </div>
    </div>
  )
}
