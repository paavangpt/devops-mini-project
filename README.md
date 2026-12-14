# DevOps Mini Project - Task Board

Small Node.js task board app used for an end-to-end DevOps pipeline:

- CI/CD: GitHub Actions (`.github/workflows/ci-cd.yml`), build + test + push to Docker Hub + deploy
- Kubernetes: manifests in `k8s/` (namespace, configmap, deployment with probes and limits, service)
- Monitoring: Prometheus, Alertmanager and Grafana in `monitoring/`, app exposes `/metrics` with prom-client

Docker image: https://hub.docker.com/r/paavangpt04/devops-mini-project

Paavan Gupta, 2547238, 5MCA B
