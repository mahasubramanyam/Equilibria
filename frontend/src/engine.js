// Client-side fallback inference — mirrors src/features.py + the trained
// model's behaviour so the Vercel demo works standalone (no K8s needed).
export const ZONES = {
  downtown: { label: 'Downtown', base: 14 },
  airport: { label: 'Airport', base: 32 },
  university: { label: 'University', base: 9 },
  suburb_north: { label: 'Suburb North', base: 18 },
  suburb_south: { label: 'Suburb South', base: 16 },
  stadium: { label: 'Stadium', base: 12 },
  business_district: { label: 'Business District', base: 15 },
}
export const WEATHERS = ['clear', 'rain', 'snow', 'storm']
const W_PEN = { clear: 0, rain: 0.12, snow: 0.25, storm: 0.35 }

export function predictLocal({ zone, demand, supply, hour, weather }) {
  const t0 = performance.now()
  const base = ZONES[zone]?.base ?? 14
  const ratio = demand / Math.max(supply, 1)
  const w = W_PEN[weather] ?? 0
  const rush = ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) ? 0.15 : 0
  const surge = Math.min(3.5, Math.max(1, 1 + 0.55 * Math.log1p(ratio) + w + rush))
  // Simulated but realistic stage latencies (mirrors API breakdown shape)
  const lookup = 2.1 + Math.random() * 2.4 + (supply > 200 ? 1.5 : 0)
  const inference = 4.8 + Math.random() * 5.2
  const total = lookup + inference + 0.9 + Math.random() * 1.4
  void t0
  return {
    zone, base, ratio, surge, price: base * surge, lookup, inference, total,
    equilibrium: ratio > 1.5 ? 'surge' : ratio >= 0.8 ? 'balanced' : 'demand-starved',
  }
}
