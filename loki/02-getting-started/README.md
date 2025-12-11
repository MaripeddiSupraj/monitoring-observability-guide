# 🚀 Quick Start: Loki in 5 Minutes

Get Loki running locally with Promtail and Grafana using Docker Compose. You'll have a complete logging stack ready to explore!

## Prerequisites

- Docker and Docker Compose installed
- 2GB free RAM
- Port 3000, 3100 available

## One-Command Setup

```bash
cd docker-setup
docker-compose up -d
```

**That's it!** 🎉

In about 30 seconds, you'll have:
- ✅ Loki running on `http://localhost:3100`
- ✅ Grafana running on `http://localhost:3000`
- ✅ Promtail collecting logs from the sample app
- ✅ Sample Node.js app generating logs

## Access Your Stack

### Grafana Dashboard
1. Open [http://localhost:3000](http://localhost:3000)
2. Login with:
   - Username: `admin`
   - Password: `admin`
3. Skip password change (or set a new one)

### Explore Logs
1. Click **Explore** (compass icon) in the left sidebar
2. Select **Loki** as the data source
3. Try this query:
   ```logql
   {app="sample-app"}
   ```
4. Click **Run Query** → See logs appear!

## What Just Happened?

Let's break down what Docker Compose created:

```
┌─────────────────┐
│  Sample App     │ → Generates logs to stdout
│  (Node.js)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Promtail       │ → Collects Docker logs
│  (Log Agent)    │   Adds labels: {app="sample-app"}
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Loki           │ → Stores logs
│  (Port 3100)    │   Queries with LogQL
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Grafana        │ → Visualizes logs
│  (Port 3000)    │   Beautiful dashboards
└─────────────────┘
```

## Try These Queries

### 1. **See all logs**
```logql
{app="sample-app"}
```

### 2. **Filter for errors only**
```logql
{app="sample-app"} |= "error"
```

### 3. **Parse JSON logs**
```logql
{app="sample-app"} | json | level="error"
```

### 4. **Count logs per minute**
```logql
sum(rate({app="sample-app"}[1m]))
```

### 5. **Search for specific user**
```logql
{app="sample-app"} | json | userId="12345"
```

## Explore the Sample App

The sample app generates realistic logs every 2 seconds:

```json
{
  "timestamp": "2024-12-11T18:30:45.123Z",
  "level": "info",
  "message": "User action completed",
  "userId": "user_42",
  "action": "checkout",
  "duration": 234
}
```

### Generate Different Log Types

The app randomly generates:
- 70% `info` logs
- 20% `warn` logs  
- 10% `error` logs

**View app logs directly:**
```bash
docker logs -f sample-app
```

## Configuration Files

### Loki Config (`loki-config.yaml`)
```yaml
auth_enabled: false

server:
  http_listen_port: 3100

ingester:
  lifecycler:
    ring:
      kvstore:
        store: inmemory
      replication_factor: 1
  chunk_idle_period: 5m
  max_chunk_age: 1h

schema_config:
  configs:
    - from: 2020-10-24
      store: boltdb-shipper
      object_store: filesystem
      schema: v11
      index:
        prefix: index_
        period: 24h

storage_config:
  boltdb_shipper:
    active_index_directory: /loki/boltdb-shipper-active
    cache_location: /loki/boltdb-shipper-cache
    shared_store: filesystem
  filesystem:
    directory: /loki/chunks
```

### Promtail Config (`promtail-config.yaml`)
```yaml
server:
  http_listen_port: 9080

positions:
  filename: /tmp/positions.yaml

clients:
  - url: http://loki:3100/loki/api/v1/push

scrape_configs:
  - job_name: docker
    docker_sd_configs:
      - host: unix:///var/run/docker.sock
    relabel_configs:
      - source_labels: ['__meta_docker_container_name']
        target_label: 'container'
      - source_labels: ['__meta_docker_container_log_stream']
        target_label: 'stream'
```

## Next Steps

### 📚 **Learn More**
- [Understanding LogQL Queries →](../03-querying/basic-queries.md)
- [Grafana Integration →](../04-grafana-integration/setup.md)

### 🎯 **Try Advanced Features**
- Create custom dashboards
- Set up alerting rules
- Add more applications to monitor

### 🧹 **Clean Up**
When you're done experimenting:
```bash
docker-compose down -v
```

This removes all containers and volumes.

---

**Having issues?** Check the [Troubleshooting Guide →](../06-troubleshooting/common-issues.md)
