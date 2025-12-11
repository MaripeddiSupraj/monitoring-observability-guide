# 🪵 Grafana Loki: Complete Learning Guide

> **Learn Loki from zero to production** with hands-on examples, visual explanations, and real-world patterns.

![What is Loki](01-concepts/diagrams/what-is-loki.png)

## 🎯 What You'll Learn

This guide teaches you Grafana Loki—a cost-effective, scalable log aggregation system designed for cloud-native environments. Unlike traditional logging systems that index everything, Loki only indexes labels, making it:

- 💰 **10x cheaper** than Elasticsearch
- ⚡ **Faster** for label-based queries  
- 🎨 **Native to Grafana** for unified observability
- ☁️ **Cloud-ready** with object storage support

## 📚 Learning Path

### Level 1: Understand the Basics (15 min)
**Start here if you're new to Loki**

- [📖 What is Loki?](01-concepts/what-is-loki.md) - Why Loki exists and when to use it
- [🏗️ Architecture Overview](01-concepts/architecture.md) - How Loki works under the hood

**Key Takeaways:** Loki vs ELK, label-based indexing, core components

---

### Level 2: Get Hands-On (10 min)
**Run Loki locally and see it in action**

- [🚀 Quick Start](02-getting-started/README.md) - One command to launch complete stack
- [📦 Docker Setup](02-getting-started/docker-setup/) - Loki + Promtail + Grafana + Sample App

**What You'll Build:**
```
✅ Loki collecting logs
✅ Grafana visualizing data  
✅ Sample app generating realistic logs
✅ Your first LogQL queries
```

**Time to working setup:** < 5 minutes

---

### Level 3: Master Querying (30 min)
**Learn LogQL - Loki's powerful query language**

- [🔍 Basic Queries](03-querying/basic-queries.md) - Filters, parsers, labels
- [🚀 Advanced Queries](03-querying/advanced-queries.md) - Metrics, aggregations, patterns

**You'll Learn:**
- Stream selectors and filters
- JSON/logfmt parsing
- Metric extraction from logs
- Aggregations and functions
- Query optimization

**Example Queries:**
```logql
# Find errors
{app="api"} | json | level="error"

# Calculate error rate
(sum(rate({app="api"} |= "error" [5m])) / sum(rate({app="api"} [5m]))) * 100

# P95 latency
quantile_over_time(0.95, {app="api"} | json | unwrap duration [5m])
```

---

### Level 4: Visualize with Grafana (20 min)
**Build dashboards and alerts**

- [📊 Grafana Integration](04-grafana-integration/setup.md)
- Dashboard templates
- Alerting setup
- Variables and transformations

**Pre-built Dashboards:**
- Application Overview
- Performance Monitoring
- Error Tracking
- User Activity

---

### Level 5: Go to Production (45 min)
**Deploy Loki at scale**

- [☸️ Kubernetes Deployment](05-production/kubernetes-deployment.md)
- [📈 Scaling Guide](05-production/scaling.md)
- [✨ Best Practices](05-production/best-practices.md)

**Production Topics:**
- High availability setup
- Object storage configuration
- Resource planning
- Retention policies
- Monitoring Loki itself

---

## 🛠️ Quick Start

**Get everything running in 30 seconds:**

```bash
git clone https://github.com/MaripeddiSupraj/monitoring-observability-guide.git
cd monitoring-observability-guide/loki/02-getting-started/docker-setup
docker-compose up -d
```

**Access:**
- 📊 Grafana: http://localhost:3000 (admin/admin)
- 🪵 Loki API: http://localhost:3100
- 📱 Sample App: Generating logs automatically

**Your first query:**
```logql
{app="sample-app"} | json | level="error"
```

---

## 🎓 Learning Philosophy

This guide is different from typical documentation:

### ✨ **Visual Learning**
Every concept includes diagrams, flow charts, and visual aids to make complex ideas click instantly.

### 🔨 **Hands-On Examples**
No "left as an exercise" here. Every example includes complete, working code you can copy-paste and run.

### 📖 **Progressive Complexity**
Start simple, build mastery. Each section assumes only knowledge from previous sections.

### 🎯 **Real-World Focus**
Learn patterns you'll actually use in production, not just toy examples.

---

## 🗂️ Repository Structure

```
loki/
├── 01-concepts/              # Understanding Loki
│   ├── what-is-loki.md
│   ├── architecture.md
│   └── diagrams/             # Visual aids
│
├── 02-getting-started/       # Hands-on quick start
│   ├── README.md
│   ├── docker-setup/         # Complete Docker stack
│   │   ├── docker-compose.yml
│   │   ├── loki-config.yaml
│   │   ├── promtail-config.yaml
│   │   └── grafana-datasources.yaml
│   └── sample-app/           # Demo app
│       ├── index.js
│       └── package.json
│
├── 03-querying/              # LogQL mastery
│   ├── basic-queries.md
│   ├── advanced-queries.md
│   └── query-examples/
│
├── 04-grafana-integration/   # Visualization
│   ├── setup.md
│   └── dashboard-examples/
│
├── 05-production/            # Scale to production
│   ├── kubernetes-deployment.md
│   ├── scaling.md
│   └── best-practices.md
│
└── 06-troubleshooting/       # Debug issues
    └── common-issues.md
```

---

## 💡 When to Use Loki

### ✅ Perfect For:
- **Kubernetes & containers** - Native label support
- **Cost-conscious teams** - Dramatically cheaper than ELK
- **Grafana users** - Unified metrics + logs
- **High log volume** - Scales horizontally
- **Structured logs** - JSON/logfmt parsing

### ⚠️ Consider Alternatives For:
- **Full-text search** requirements (use Elasticsearch)
- **Complex analytics** on log content (use ELK)
- **Compliance** requiring indexed content
- **Legacy apps** without structured logs

---

## 🚀 Key Features

| Feature | Benefit |
|---------|---------|
| **Label-based indexing** | 10x lower storage costs |
| **LogQL** | Powerful, Prometheus-like queries |
| **Grafana native** | Unified metrics + logs + traces |
| **Object storage** | Unlimited, cheap log retention |
| **Horizontal scaling** | Handle terabytes per day |
| **Multi-tenancy** | Isolate logs by team/org |

---

## 📊 Comparison

| | Loki | Elasticsearch | CloudWatch Logs |
|-|------|---------------|-----------------|
| **Indexing** | Labels only | Full-text | Full-text |
| **Cost (1TB/month)** | ~$50 | ~$500 | ~$300 |
| **Query Speed** | Fast (labels) | Fast (full-text) | Medium |
| **Setup** | Simple | Complex | Managed |
| **Scaling** | Easy | Medium | Auto |
| **Best For** | K8s, cost | Search | AWS-only |

---

## 🤝 Contributing

Found an issue? Have a suggestion? Contributions welcome!

This is a living guide—help make it better for everyone learning observability.

---

## 📖 Additional Resources

- [Official Loki Docs](https://grafana.com/docs/loki/latest/)
- [Grafana Community](https://community.grafana.com/)
- [LogQL Reference](https://grafana.com/docs/loki/latest/logql/)

---

## ⚡ Next Steps

**Complete beginner?** Start with [What is Loki?](01-concepts/what-is-loki.md)

**Want to try it now?** Jump to [Quick Start](02-getting-started/README.md)

**Need production setup?** Go to [Kubernetes Deployment](05-production/kubernetes-deployment.md)

**Stuck on something?** Check [Troubleshooting](06-troubleshooting/common-issues.md)

---

**Happy logging!** 🪵✨
