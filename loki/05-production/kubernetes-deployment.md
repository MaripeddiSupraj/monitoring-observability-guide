# ☸️ Kubernetes Production Deployment

Deploy Loki in Kubernetes for production workloads with high availability, scalability, and reliability.

## Deployment Options

### Option 1: Helm Chart (Recommended)
The official Grafana Loki Helm chart supports multiple deployment modes.

### Option 2: Manual Manifests
For full control, deploy using Kubernetes manifests.

---

## Prerequisites

- Kubernetes cluster (1.19+)
- kubectl configured
- Helm 3.x (for Helm deployment)
- Object storage (S3, GCS, Azure Blob)
- 3+ worker nodes recommended

---

## Quick Start with Helm

### Add Grafana Helm Repository
```bash
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update
```

### Install Loki (Simple Scalable Mode)
```bash
helm install loki grafana/loki \
  --namespace loki-stack \
  --create-namespace \
  --set loki.storage.type=s3 \
  --set loki.storage.s3.endpoint=s3.amazonaws.com \
  --set loki.storage.s3.region=us-east-1 \
  --set loki.storage.bucketNames.chunks=my-loki-chunks \
  --set loki.storage.bucketNames.ruler=my-loki-ruler
```

### Install Promtail (Log Collector)
```bash
helm install promtail grafana/promtail \
  --namespace loki-stack \
  --set config.lokiAddress=http://loki-gateway/loki/api/v1/push
```

---

## Production Values Configuration

Create `loki-values.yaml`:

```yaml
loki:
  # Use Simple Scalable deployment mode
  deploymentMode: SimpleScalable
  
  storage:
    type: s3
    bucketNames:
      chunks: loki-chunks-prod
      ruler: loki-ruler-prod
      admin: loki-admin-prod
    s3:
      region: us-east-1
      endpoint: s3.amazonaws.com
      # Use IRSA or node IAM role
      
  # Retention configuration
  limits_config:
    retention_period: 30d
    max_query_lookback: 30d
    
  schemaConfig:
    configs:
      - from: "2024-01-01"
        store: tsdb
        object_store: s3
        schema: v12
        index:
          prefix: loki_index_
          period: 24h

# Components scaling
read:
  replicas: 3
  resources:
    requests:
      cpu: 500m
      memory: 1Gi
    limits:
      cpu: 2
      memory: 4Gi

write:
  replicas: 3
  resources:
    requests:
      cpu: 500m
      memory: 1Gi
    limits:
      cpu: 2
      memory: 4Gi
      
backend:
  replicas: 2
  resources:
    requests:
      cpu: 250m
      memory: 512Mi
    limits:
      cpu: 1
      memory: 2Gi

# Gateway (nginx)
gateway:
  enabled: true
  replicas: 2
  ingress:
    enabled: true
    hosts:
      - host: loki.example.com
        paths:
          - path: /
            pathType: Prefix

# Monitoring
monitoring:
  dashboards:
    enabled: true
  rules:
    enabled: true
  serviceMonitor:
    enabled: true
```

Install with values:
```bash
helm install loki grafana/loki \
  --namespace loki-stack \
  --create-namespace \
  -f loki-values.yaml
```

---

## Promtail Production Configuration

Create `promtail-values.yaml`:

```yaml
config:
  # Loki endpoint
  lokiAddress: http://loki-gateway.loki-stack.svc.cluster.local/loki/api/v1/push
  
  snippets:
    scrapeConfigs: |
      # Kubernetes pod logs
      - job_name: kubernetes-pods
        kubernetes_sd_configs:
          - role: pod
        pipeline_stages:
          - cri: {}
          - json:
              expressions:
                level: level
                timestamp: timestamp
          - labels:
              level:
          - timestamp:
              source: timestamp
              format: RFC3339Nano
        relabel_configs:
          # Add namespace
          - source_labels:
              - __meta_kubernetes_pod_namespace
            target_label: namespace
          # Add pod name
          - source_labels:
              - __meta_kubernetes_pod_name
            target_label: pod
          # Add container name
          - source_labels:
              - __meta_kubernetes_pod_container_name
            target_label: container
          # Add app label
          - source_labels:
              - __meta_kubernetes_pod_label_app
            target_label: app

resources:
  requests:
    cpu: 100m
    memory: 128Mi
  limits:
    cpu: 500m
    memory: 512Mi

# Run on all nodes
tolerations:
  - effect: NoSchedule
    operator: Exists
```

Install Promtail:
```bash
helm install promtail grafana/promtail \
  --namespace loki-stack \
  -f promtail-values.yaml
```

---

## Object Storage Setup

### AWS S3
```bash
# Create S3 buckets
aws s3 mb s3://loki-chunks-prod
aws s3 mb s3://loki-ruler-prod
aws s3 mb s3://loki-admin-prod

# Create IAM policy
cat > loki-s3-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::loki-*"
      ]
    }
  ]
}
EOF

aws iam create-policy \
  --policy-name LokiS3Access \
  --policy-document file://loki-s3-policy.json
```

### Google Cloud Storage
```bash
# Create GCS buckets
gsutil mb gs://loki-chunks-prod
gsutil mb gs://loki-ruler-prod
gsutil mb gs://loki-admin-prod

# Create service account
gcloud iam service-accounts create loki-storage \
  --display-name "Loki Storage Access"

# Grant permissions
gsutil iam ch \
  serviceAccount:loki-storage@PROJECT_ID.iam.gserviceaccount.com:objectAdmin \
  gs://loki-chunks-prod
```

---

## High Availability Setup

### Multi-Zone Deployment
```yaml
# loki-values.yaml
read:
  affinity:
    podAntiAffinity:
      preferredDuringSchedulingIgnoredDuringExecution:
        - weight: 100
          podAffinityTerm:
            labelSelector:
              matchExpressions:
                - key: app.kubernetes.io/component
                  operator: In
                  values:
                    - read
            topologyKey: topology.kubernetes.io/zone

write:
  affinity:
    podAntiAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        - labelSelector:
            matchExpressions:
              - key: app.kubernetes.io/component
                operator: In
                values:
                  - write
          topologyKey: topology.kubernetes.io/zone
```

### Pod Disruption Budgets
```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: loki-read-pdb
  namespace: loki-stack
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app.kubernetes.io/component: read
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: loki-write-pdb
  namespace: loki-stack
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app.kubernetes.io/component: write
```

---

## Monitoring Loki Itself

### ServiceMonitor for Prometheus
```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: loki
  namespace: loki-stack
spec:
  selector:
    matchLabels:
      app.kubernetes.io/name: loki
  endpoints:
    - port: http-metrics
      interval: 30s
```

### Key Metrics to Monitor
- `loki_ingester_chunks_created_total` - Ingestion rate
- `loki_request_duration_seconds` - Query performance
- `loki_ingester_memory_chunks` - Memory usage
- `loki_distributor_bytes_received_total` - Data volume

---

## Security Best Practices

### Network Policies
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: loki-ingress
  namespace: loki-stack
spec:
  podSelector:
    matchLabels:
      app.kubernetes.io/name: loki
  policyTypes:
    - Ingress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              name: loki-stack
        - podSelector:
            matchLabels:
              app: promtail
      ports:
        - protocol: TCP
          port: 3100
```

### Enable Authentication
```yaml
loki:
  auth_enabled: true
  
gateway:
  basicAuth:
    enabled: true
    username: admin
    password: <bcrypt-hashed-password>
```

---

## Troubleshooting

### Check Pod Status
```bash
kubectl get pods -n loki-stack
kubectl logs -n loki-stack -l app.kubernetes.io/name=loki
```

### Test Connectivity
```bash
kubectl run -it --rm debug --image=curlimages/curl --restart=Never -- \
  curl http://loki-gateway.loki-stack.svc.cluster.local/ready
```

### View Loki Metrics
```bash
kubectl port-forward -n loki-stack svc/loki-gateway 3100:80
curl http://localhost:3100/metrics
```

---

**Next:** [Scaling Guide →](scaling.md)
