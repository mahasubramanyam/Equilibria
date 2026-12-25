import { Database, Flame, GraduationCap, ArrowRight, Table2, Zap } from 'lucide-react'

function Column({ icon: Icon, title, items, accent }) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-5">
      <h4 className="flex items-center gap-2 font-bold text-white"><Icon size={17} style={{ color: accent }} /> {title}</h4>
      <ul className="mt-3 space-y-2 text-sm text-zinc-400">
        {items.map((x) => <li key={x} className="flex gap-2"><span style={{ color: accent }}>•</span>{x}</li>)}
      </ul>
    </div>
  )
}

export default function SkewVisualizer() {
  return (
    <div>
      <div className="grid items-stretch gap-4 md:grid-cols-3">
        <Column icon={GraduationCap} title="Offline Training" accent="#FBBF24" items={[
          'Feast get_historical_features() — point-in-time correct joins',
          'Parquet offline store (S3 in cloud, local file in demo)',
          'src/train.py trains HistGradientBoosting on this view',
          'No future leakage: features as-of each event timestamp',
        ]} />
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-5 text-center">
          <Database size={28} className="text-accent" />
          <p className="font-bold text-white">One Feature Definition</p>
          <p className="font-mono text-xs text-zinc-400">feature_repo/features.py<br />zone_pricing_features</p>
          <ArrowRight className="rotate-90 text-accent md:rotate-0" />
          <p className="text-xs text-zinc-400">Identical <span className="font-mono text-accent">compute_features()</span> math on both sides → <span className="text-white">zero training-serving skew</span></p>
        </div>
        <Column icon={Zap} title="Online Serving" accent="#5EEAD4" items={[
          'Feast materialize-incremental → Redis online store',
          'GET /predict reads features in < 10ms',
          'Same schema: demand_15m, supply_ratio, surge_momentum…',
          'Airflow DAG refreshes features every 5 minutes',
        ]} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-panel2 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-white"><Table2 size={15} className="text-amber-400" /> Without Feast (the bug)</p>
          <p className="mt-2 text-sm text-zinc-400">Training joins “current” demand onto historical rows, serving computes features differently → model quietly degrades in production. Hard to debug, easy to ship.</p>
        </div>
        <div className="rounded-xl border border-line bg-panel2 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-white"><Flame size={15} className="text-accent" /> With Equilibria/Feast</p>
          <p className="mt-2 text-sm text-zinc-400">One <span className="font-mono text-accent">FeatureView</span> definition feeds both paths. Airflow materializes it; the API and the trainer can never disagree.</p>
        </div>
      </div>
    </div>
  )
}
