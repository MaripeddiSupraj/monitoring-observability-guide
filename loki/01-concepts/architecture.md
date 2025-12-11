# 🏗️ Loki Architecture

Understanding Loki's architecture helps you operate it effectively in production. Don't worry—it's simpler than it looks!

![Loki Architecture](diagrams/architecture.png)

## The Big Picture

Loki follows a **microservices architecture** where each component has a specific job. In simple deployments, all components can run in a single binary. In production, they're separated for scalability.

## Core Components

### 1. **Distributor** 🚪
**Job**: Front door for incoming logs

The distributor is the first component that receives log streams from clients (like Promtail). 

**What it does:**
- ✅ Validates log entries and labels
- ✅ Checks that timestamps are in order
- ✅ Rate limiting (prevents log floods)
- ✅ Forwards logs to multiple ingesters (for replication)

**Think of it as**: Airport security—checks everything before entry.

```mermaid
graph LR
    A[Promtail] -->|Push logs| B[Distributor]
    B -->|Validate & route| C[Ingester 1]
    B -->|Validate & route| D[Ingester 2]
    B -->|Validate & route| E[Ingester 3]
```

---

### 2. **Ingester** 📦
**Job**: Batch, compress, and write logs to storage

The ingester receives log streams from the distributor and writes them to long-term storage.

**What it does:**
- 📝 Batches logs into **chunks** (compressed blocks)
- 💾 Writes chunks to object storage (S3, GCS, etc.)
- 🏃 Keeps recent logs in memory for fast queries
- 🔄 Flushes chunks periodically or when full

**Think of it as**: A warehouse worker who packs items efficiently before storage.

**Key Settings:**
```yaml
ingester:
  chunk_idle_period: 5m      # Flush after 5 min of inactivity
  chunk_retain_period: 30s   # Keep in memory for queries
  max_chunk_age: 1h          # Force flush after 1 hour
```

---

### 3. **Querier** 🔍
**Job**: Handle LogQL queries and return results

When you query logs in Grafana, the querier does the heavy lifting.

**What it does:**
- 📊 Receives LogQL queries from Grafana
- 🔎 Searches both ingesters (recent data) and storage (older data)
- 🧮 Aggregates and filters results
- 📤 Returns matching log lines

**Smart caching**: The querier caches chunk data to speed up repeated queries.

---

### 4. **Query Frontend** (Optional) ⚡
**Job**: Optimize and split large queries

For production systems, the query frontend sits in front of queriers.

**What it does:**
- ✂️ Splits large time-range queries into smaller chunks
- 🔄 Retries failed queries
- 📦 Caches query results
- ⚖️ Load balances across queriers

**Think of it as**: A smart assistant that makes your queries faster and more reliable.

---

### 5. **Compactor** (Optional) 🗜️
**Job**: Optimize storage by deduplicating and compacting chunks

**What it does:**
- 🔄 Merges small chunks into larger ones
- 🧹 Removes duplicate data
- 📉 Reduces storage costs over time

---

## Storage Architecture

### Index Store
Loki stores an index mapping labels to chunk IDs. Options include:
- **BoltDB** (local, testing)
- **DynamoDB** (AWS)
- **Bigtable** (GCP)
- **Cassandra**

### Chunk Store
The actual log data is stored in object storage:
- **Amazon S3**
- **Google Cloud Storage (GCS)**
- **Azure Blob Storage**
- **MinIO** (self-hosted S3-compatible)

![Data Flow](diagrams/data-flow.png)

## Deployment Modes

### 🟢 **Monolithic Mode** (Simple)
All components run in a single process. Great for:
- Development
- Small deployments (<100GB/day)
- Testing

```yaml
# Single binary runs everything
loki:
  target: all
```

---

### 🟡 **Simple Scalable Mode** (Recommended)
Components are grouped into three services:
1. **Read path**: Query frontend + Querier
2. **Write path**: Distributor + Ingester
3. **Backend**: Compactor + Index gateway

Good for:
- Production workloads
- 100GB - 1TB per day
- Teams wanting high availability

---

### 🔴 **Microservices Mode** (Enterprise)
Every component runs independently. For:
- Large-scale deployments (>1TB/day)
- Maximum scalability
- Independent scaling of each component

---

## How Logs Flow Through Loki

Let's trace a log from your application to Grafana:

1. **App writes log**: `{"level":"error", "msg":"database timeout"}`
2. **Promtail scrapes** `/var/log/app.log`
3. **Promtail adds labels**: `{app="api", env="prod", level="error"}`
4. **Distributor validates** and forwards to ingesters
5. **Ingester batches** into compressed chunks
6. **Chunk written to S3**
7. **You query in Grafana**: `{app="api"} |= "timeout"`
8. **Querier fetches** matching chunks
9. **Results displayed** in Grafana

**Total time**: Sub-second for recent logs!

---

## Key Design Decisions

### Why No Full-Text Indexing?

**Cost savings**: Indexing is expensive. Loki only indexes labels (tiny metadata).

**Trade-off**: You can't do complex regex searches as fast as Elasticsearch, but:
- You save 10x on storage costs
- Queries on labeled data are lightning fast
- Most troubleshooting uses labels anyway

### Why Object Storage?

- 💰 **Cheap**: S3 is ~$0.023/GB/month
- ♾️ **Scalable**: Unlimited storage
- 🔒 **Durable**: 99.999999999% durability
- 🌍 **Distributed**: Works across regions

---

## Architecture Best Practices

### For Small Teams
```
┌─────────────────┐
│  Loki (single)  │ ← All components
│   + Promtail    │
│   + Grafana     │
└─────────────────┘
```

### For Medium Teams
```
┌─────────────┐   ┌─────────────┐
│ Write Path  │   │  Read Path  │
│ (Dist+Ing)  │   │ (QF+Querier)│
└──────┬──────┘   └──────┬──────┘
       │                 │
       └────────┬────────┘
                ▼
           ┌─────────┐
           │ Storage │
           │ (S3/GCS)│
           └─────────┘
```

---

**Next**: [Getting Started with Loki →](../02-getting-started/README.md)
