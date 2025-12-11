# 🪵 What is Loki?

> **TL;DR**: Loki is like Prometheus, but for logs. It doesn't index your log content—just labels—making it incredibly cost-effective and fast.

## The Problem: Traditional Logging is Expensive

Imagine you're running a microservices application with dozens of services. Each service generates thousands of log lines per minute. Traditional logging systems like Elasticsearch index **every word** in every log line. 

**The cost?** Massive storage, high CPU usage, and expensive cloud bills.

## The Loki Solution: Index Labels, Not Content

![What is Loki Diagram](diagrams/what-is-loki.png)

Loki takes a different approach inspired by Prometheus:

- **Labels over full-text indexing**: Instead of indexing `"user 12345 logged in at 2023-11-15"`, Loki only indexes labels like `{app="api", env="prod"}`
- **Grep-style queries**: Search through logs using patterns and filters
- **Low resource usage**: Dramatically less CPU and storage needed
- **Native Grafana integration**: Query logs alongside your metrics

## When Should You Use Loki?

### ✅ Perfect For:
- **Cloud-native applications** running in Kubernetes
- **Cost-conscious teams** wanting cheaper log aggregation
- **Prometheus users** who want a similar experience for logs
- **Teams using Grafana** for metrics visualization

### ❌ Maybe Not For:
- Complex full-text search requirements
- Compliance needs requiring log content indexing
- Teams needing advanced log analytics (use ELK instead)

## Key Concepts

### 1. **Labels**
Think of labels as metadata tags for your logs:
```
{app="checkout", environment="production", region="us-east"}
```

### 2. **Streams**
A stream is a unique combination of labels. All logs with the same labels belong to one stream.

### 3. **LogQL**
Loki's query language—similar to PromQL but for logs:
```logql
{app="api"} |= "error" | json | level="critical"
```

### 4. **Promtail**
The agent that collects logs from your applications and sends them to Loki.

## How Does It Compare?

| Feature | Loki | Elasticsearch | CloudWatch Logs |
|---------|------|---------------|-----------------|
| **Indexing** | Labels only | Full-text | Full-text |
| **Cost** | 💰 Low | 💰💰💰 High | 💰💰 Medium |
| **Setup** | Easy | Complex | Managed |
| **Query Speed** | Fast (labels) | Slower (full-text) | Medium |
| **Storage** | Object storage (S3) | Disk-based | AWS managed |
| **Best For** | K8s, metrics users | Advanced search | AWS-only apps |

## Real-World Example

**Scenario**: You want to find all error logs from your checkout service in the last hour.

**With Loki:**
```logql
{app="checkout", env="prod"} |= "error" [1h]
```
Fast query, searches only labeled streams.

**With Elasticsearch:**
```json
{
  "query": {
    "bool": {
      "must": [
        {"match": {"app": "checkout"}},
        {"match": {"message": "error"}},
        {"range": {"@timestamp": {"gte": "now-1h"}}}
      ]
    }
  }
}
```
Slower, searches entire indexed content.

## Why "Loki"?

Named after the Norse trickster god known for creating chaos—because logs can be chaotic! But unlike its namesake, Grafana Loki brings **order to the chaos** of your application logs.

---

**Next Steps**: Learn about [Loki's Architecture →](architecture.md)
