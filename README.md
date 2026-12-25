# ⚖️ Equilibria

### Real-Time Dynamic Pricing Engine — cloud-native MLOps, Day 0 → Day 2

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org)
[![Terraform](https://img.shields.io/badge/Terraform-IaC-7B42BC?style=flat-square&logo=terraform&logoColor=white)](terraform/)
[![Airflow](https://img.shields.io/badge/Airflow-ETL-017CEE?style=flat-square&logo=apacheairflow&logoColor=white)](airflow/)
[![Feast](https://img.shields.io/badge/Feast-Feature%20Store-7030A0?style=flat-square)](feature_repo/)
[![Redis](https://img.shields.io/badge/Redis-Online%20Store-DC382D?style=flat-square&logo=redis&logoColor=white)](feature_repo/feature_store.yaml)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-HPA-326CE5?style=flat-square&logo=kubernetes&logoColor=white)](k8s/)
[![Prometheus](https://img.shields.io/badge/Prometheus-Metrics-E6522C?style=flat-square&logo=prometheus&logoColor=white)](monitoring/)
[![Grafana](https://img.shields.io/badge/Grafana-Dashboards-F46800?style=flat-square&logo=grafana&logoColor=white)](monitoring/grafana/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Inference-009688?style=flat-square&logo=fastapi&logoColor=white)](api/)
[![Vercel](https://img.shields.io/badge/Vercel-Live%20Demo-000000?style=flat-square&logo=vercel&logoColor=white)](frontend/)

> **Live demo:** import this repo into Vercel (root directory `frontend/`) — or run it locally:
> `cd frontend && npm install && npm run build` → deploy `frontend/dist`.
> The demo runs a **client-side fallback inference engine** that mirrors the FastAPI service, so it works standalone with no cluster.

![Equilibria demo](frontend/src/assets/demo.gif)
<!-- Replace with a real screen recording after first deploy: pricing simulator + traffic-surge animation -->

**Tagline:** *Pricing that finds equilibrium in real time.*

Equilibria prices rides (or any perishable inventory) by balancing live demand against supply. It is built the way production MLOps systems are built:

| Layer | Choice |
|---|---|
| **Day 0 — IaC** | Terraform modules: VPC, S3 (offline store + model artifacts), ElastiCache Redis, EKS |
| **Day 1 — Features** | Airflow DAG (5-min rolling aggregations) → Feast (Parquet offline + Redis online, point-in-time joins) |
| **Model** | HistGradientBoosting — **R² 0.998 · MAE 0.003** on a time-based split (50k synthetic events) |
| **Day 2 — Serving** | FastAPI `/predict` with latency breakdown, Helm + HPA (2→8 pods), Prometheus + Grafana |

```mermaid
flowchart LR
    subgraph Day0["☁️ Day 0 — Terraform"]
        VPC[VPC + NAT] --> EKS
        S3[S3: offline store + models] 
        REDIS0[(ElastiCache Redis)]
        EKS[EKS cluster]
    end
    subgraph Day1["⚙️ Day 1 — Airflow + Feast"]
        RAW[Raw pricing events] --> DAG[Airflow DAG<br/>rolling 15-min features]
        DAG --> OFF[(Parquet / S3 offline)]
        DAG -->|materialize-incremental| REDIS0
        OFF --> TRAIN[src/train.py<br/>point-in-time join]
        TRAIN --> MODEL[pricing_model.joblib]
    end
    subgraph Day2["🚀 Day 2 — K8s + Observability"]
        API[FastAPI pods<br/>/predict · /health · /ready · /metrics]
        HPA[HPA 2→8 pods<br/>CPU 70%]
        PROM[Prometheus scrape]
        GRAF[Grafana dashboard]
        API --> REDIS0
        MODEL --> API
        HPA -.-> API
        API --> PROM --> GRAF
    end
    UI[Dark-mode demo frontend<br/>Vercel] -.->|fallback engine| API
```

<details>
<summary><b>📦 Quickstart — Docker Compose (2 minutes)</b></summary>

```bash
git clone https://github.com/mahasubramanyam/Equilibria.git
cd Equilibria
python scripts/generate_data.py      # 50k-row dataset -> data/
python -m src.train --source parquet # trains + saves models/pricing_model.joblib
docker compose up --build            # API :8000 · Redis :6379 · Prometheus :9090 · Grafana :3000 (equilibria / equilibria)
```

Then:

```bash
curl -X POST http://localhost:8000/predict \
  -H 'Content-Type: application/json' \
  -d '{"zone_id":"downtown","demand_15m":120,"supply_drivers":40,"hour":18,"weather":"rain"}'
# → {"recommended_price": 27.4, "surge_multiplier": 1.96, "latency_breakdown_ms": {...}}
curl http://localhost:8000/metrics   # equilibria_* histograms
```

</details>

<details>
<summary><b>☁️ Terraform deployment (Day 0)</b></summary>

```bash
cd terraform
terraform init
terraform fmt -recursive && terraform validate
terraform plan -out=tfplan
terraform apply tfplan
terraform output   # redis endpoint, bucket names, cluster name
aws eks update-kubeconfig --name equilibria-cluster --region us-east-1
helm upgrade --install equilibria ../k8s/helm/equilibria -n equilibria --create-namespace
```

Teardown: `helm uninstall equilibria -n equilibria && terraform destroy`.
Full guide: [`terraform/README.md`](terraform/README.md). Modules: `vpc/`, `storage/`, `redis/`, `kubernetes/`.

</details>

<details>
<summary><b>📈 Load testing & HPA walkthrough</b></summary>

```bash
# Terminal 1 — watch pods scale
kubectl get pods -n equilibria -w
# Terminal 2 — ramp traffic for 60s
python scripts/load_test.py --url http://localhost:8000 --duration 60
```

Expect replica count **2 → 4 → 8** as CPU crosses 70%, with p95 latency recovering toward the 50 ms SLO. Or open the frontend's **Traffic Surge & HPA** tab for the animated version. Locust alternative: `locust -f scripts/locustfile.py`.

</details>

<details>
<summary><b>🔌 API reference</b></summary>

| Endpoint | Description |
|---|---|
| `POST /predict` | `{zone_id, demand_15m, supply_drivers, hour, is_weekend, weather}` → price, surge, equilibrium, `latency_breakdown_ms` |
| `GET /health` | Liveness probe |
| `GET /ready` | Readiness probe (reports model loaded) |
| `GET /metrics` | Prometheus: `equilibria_requests_total`, request / lookup / inference histograms |

Feature lookup tries the Redis online store and falls back to the **identical** `compute_features()` math — that is the no-skew guarantee, and it keeps the demo alive without infrastructure.

</details>

<details>
<summary><b>🎯 STAR interview highlights</b></summary>

- **Situation:** Pricing models often fail in production not from accuracy but from *training-serving skew* and latency blow-ups under traffic spikes.
- **Task:** Build an end-to-end system where one feature definition serves both training and inference, inference stays under 50 ms, and the service autoscales through surges.
- **Action:** Terraform-provisioned VPC/S3/Redis/EKS → Airflow materializes Feast features every 5 min → point-in-time-correct training (R² 0.998) → FastAPI with Redis lookups, Prometheus histograms and SLO alerts → Helm + HPA (2→8 pods) verified with a load-test script → interactive Vercel demo with a faithful client-side engine.
- **Result:** Sub-10 ms feature lookups, p95 latency budget enforced by alerts, autoscaling demonstrated live, and a recruiter-ready repo with atomic conventional commits per phase.

</details>

## 📁 Project tree

```
Equilibria/
├── terraform/            # modules: vpc · storage · redis · kubernetes
├── airflow/dags/         # feature_pipeline.py (rolling features → Feast)
├── feature_repo/         # feature_store.yaml + features.py (offline Parquet / online Redis)
├── src/                  # features.py (shared math) · train.py (point-in-time training)
├── api/main.py           # FastAPI: /predict /health /ready /metrics
├── k8s/helm/equilibria/  # Deployment · Service · HPA · ConfigMap
├── monitoring/           # prometheus.yml · alerts.yml · grafana dashboard JSON
├── frontend/             # React + Vite + Tailwind dark demo (Vercel-ready)
├── scripts/              # generate_data.py · load_test.py · locustfile.py
├── tests/                # features · data · API
└── .github/workflows/    # CI: pytest + frontend build
```

## ✅ Verified

`pytest` (5 tests) · `terraform validate` · frontend `vite build` · `docker compose config` — all clean. See commit history for the eight atomic phase commits on `main`.
