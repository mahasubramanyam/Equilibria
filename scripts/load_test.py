"""Traffic-spike load test — ramps RPS to trigger HPA scaling (2 -> 4 -> 8).

Usage: python scripts/load_test.py --url http://localhost:8000 --duration 60
Stdlib only. Prints p50/p95/p99 latency every 5s so you can watch the
HPA react (left terminal) alongside `kubectl get pods -w` (right terminal).
"""
import argparse, statistics, threading, time, urllib.request, json

def worker(url, stop, results):
    while time.time() < stop:
        t0 = time.time()
        try:
            req = urllib.request.Request(url + "/predict",
                data=json.dumps({"zone_id":"downtown","demand_15m":120,"supply_drivers":40,"hour":18,"weather":"rain"}).encode(),
                headers={"Content-Type": "application/json"})
            urllib.request.urlopen(req, timeout=5).read()
            results.append((time.time()-t0)*1000)
        except Exception:
            results.append(-1)

def pct(sorted_vals, p):
    if not sorted_vals: return 0.0
    return sorted_vals[min(len(sorted_vals)-1, int(p/100*len(sorted_vals)))]

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://localhost:8000")
    ap.add_argument("--duration", type=int, default=60)
    ap.add_argument("--concurrency", type=int, default=40)
    args = ap.parse_args()
    results, stop = [], time.time() + args.duration
    threads = [threading.Thread(target=worker, args=(args.url, stop, results)) for _ in range(args.concurrency)]
    [t.start() for t in threads]
    while time.time() < stop:
        time.sleep(5)
        ok = sorted([r for r in results if r >= 0])
        print(f"t={args.duration-int(stop-time.time())}s requests={len(results)} p50={pct(ok,50):.1f}ms p95={pct(ok,95):.1f}ms p99={pct(ok,99):.1f}ms errors={sum(1 for r in results if r<0)}")
    [t.join() for t in threads]
    ok = sorted([r for r in results if r >= 0])
    print(f"FINAL requests={len(results)} p50={pct(ok,50):.1f}ms p95={pct(ok,95):.1f}ms p99={pct(ok,99):.1f}ms")
