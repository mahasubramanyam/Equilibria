import { useState } from 'react'
import { Scale, Github, Rocket, Database, Activity, ArrowRight } from 'lucide-react'
import PricingSimulator from './components/PricingSimulator.jsx'
import HpaSimulator from './components/HpaSimulator.jsx'
import SkewVisualizer from './components/SkewVisualizer.jsx'

const TABS = [
  { id: 'pricing', label: 'Live Pricing Simulator', icon: Scale },
  { id: 'hpa', label: 'Traffic Surge & HPA', icon: Activity },
  { id: 'skew', label: 'Training-Serving Skew', icon: Database },
]

export default function App() {
  const [tab, setTab] = useState('pricing')
  return (
    <div className="min-h-screen bg-ink font-sans text-zinc-200 antialiased">
      <header className="border-b border-line bg-ink/90 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-black"><Scale size={19} /></div>
            <div>
              <p className="text-base font-extrabold leading-none text-white">Equilibria</p>
              <p className="text-[11px] text-zinc-500">Real-Time Dynamic Pricing Engine · v1.0</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1 text-xs text-zinc-300 sm:flex">
              <span className="live-dot h-2 w-2 rounded-full bg-accent" /> Live demo · client-side engine
            </span>
            <a href="https://github.com/mahasubramanyam/Equilibria" target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-black hover:bg-zinc-200">
              <Github size={14} /> GitHub
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <section className="fade-up py-10 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            <Rocket size={13} /> Terraform · Airflow · Feast · FastAPI · Kubernetes · Prometheus
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Pricing that finds <span className="text-accent">equilibrium</span> in real time.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-zinc-400">
            An end-to-end MLOps system: Day-0 Terraform infra, Airflow + Feast features (offline Parquet + online Redis,
            zero training-serving skew), a sub-50ms FastAPI inference service, and Kubernetes HPA autoscaling — all observable in Grafana.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2 font-mono text-[11px]">
            {['50k-row dataset', 'R² 0.998 · MAE 0.003', 'p95 target < 50ms', 'HPA 2 → 8 pods'].map((b) => (
              <span key={b} className="rounded-full border border-line bg-panel px-3 py-1 text-zinc-300">{b}</span>
            ))}
          </div>
        </section>

        <nav className="mb-6 flex flex-wrap gap-2" role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === id ? 'bg-accent text-black' : 'border border-line bg-panel text-zinc-300 hover:bg-panel2'}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>

        <section key={tab} className="fade-up">
          {tab === 'pricing' && <PricingSimulator />}
          {tab === 'hpa' && <HpaSimulator />}
          {tab === 'skew' && <SkewVisualizer />}
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { t: 'Try the API locally', d: 'docker compose up — then POST /predict and watch /metrics feed Prometheus + Grafana on :3000.', c: 'curl -X POST localhost:8000/predict -d \'{"zone_id":"downtown","demand_15m":120,"supply_drivers":40}\'' },
            { t: 'Deploy the infra', d: 'cd terraform && terraform init && terraform apply — VPC, S3, Redis and EKS in minutes.', c: 'terraform apply # see terraform/README.md' },
            { t: 'Stress the autoscaler', d: 'Run scripts/load_test.py while watching kubectl get pods -w — HPA scales 2 → 8 under load.', c: 'python scripts/load_test.py --duration 60' },
          ].map((x) => (
            <div key={x.t} className="rounded-2xl border border-line bg-panel p-5">
              <h4 className="flex items-center gap-2 font-bold text-white">{x.t} <ArrowRight size={14} className="text-accent" /></h4>
              <p className="mt-2 text-sm text-zinc-400">{x.d}</p>
              <code className="mt-3 block overflow-x-auto rounded-lg bg-black px-3 py-2 font-mono text-[11px] text-teal-200">{x.c}</code>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-zinc-500">
        Equilibria · Built with Terraform, Airflow, Feast, FastAPI, Kubernetes &amp; Prometheus ·{' '}
        <a className="text-accent hover:underline" href="https://github.com/mahasubramanyam/Equilibria" target="_blank" rel="noreferrer">github.com/mahasubramanyam/Equilibria</a>
      </footer>
    </div>
  )
}
