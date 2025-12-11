# 🐛 Troubleshooting Common Issues

Running into problems? This guide covers the most common issues and how to fix them!

## Installation & Setup Issues

### Issue 1: Docker Containers Won't Start

**Symptoms:**
```bash
docker-compose up -d
# Error: port already in use
```

**Solution:**
```bash
# Check what's using the port
lsof -i :3100  # Loki
lsof -i :3000  # Grafana

# Stop conflicting services or change ports in docker-compose.yml
```

---

### Issue 2: Loki Not Receiving Logs

**Symptoms:**
- Grafana shows "No logs found"
- Sample app is running but no data

**Diagnosis:**
```bash
# Check Promtail logs
docker logs promtail

# Check Loki logs
docker logs loki

# Test Loki API
curl http://localhost:3100/ready
curl http://localhost:3100/metrics
```

**Common Causes:**

**A) Promtail can't reach Loki**
```yaml
# promtail-config.yaml
clients:
  - url: http://loki:3100/loki/api/v1/push  # ✅ Use service name in Docker
  # NOT: http://localhost:3100  # ❌ Won't work in container
```

**B) Docker socket not mounted**
```yaml
# docker-compose.yml
promtail:
  volumes:
    - /var/run/docker.sock:/var/run/docker.sock  # Must be present
```

**C) No containers match scrape config**
```bash
# Check container labels
docker inspect sample-app | grep -A5 Labels

# Verify Promtail is discovering containers
docker logs promtail | grep "containers_found"
```

---

### Issue 3: Grafana Can't Connect to Loki

**Symptoms:**
- "Data source connected but no labels found"
- "Connection refused"

**Solution:**

**Check network connectivity:**
```bash
# From Grafana container
docker exec grafana wget -O- http://loki:3100/ready
```

**Verify datasource URL:**
```yaml
# grafana-datasources.yaml
url: http://loki:3100  # ✅ Use Docker service name
# NOT: http://localhost:3100  # ❌
```

**Restart Grafana:**
```bash
docker restart grafana
```

---

## Query Issues

### Issue 4: Query Returns No Data

**Symptoms:**
- Query syntax is correct
- But no logs appear

**Checklist:**

✅ **Check time range**
```
Expand time range to "Last 24 hours"
```

✅ **Verify labels exist**
```logql
# List all label names
{} | label_values(app)

# Or use Log Browser in Grafana
```

✅ **Test simpler query**
```logql
# Start simple
{app="sample-app"}

# Then add filters
{app="sample-app"} | json
{app="sample-app"} | json | level="error"
```

✅ **Check label values**
```bash
# In Grafana Explore, click "Log browser"
# Select labels from dropdown to see what exists
```

---

### Issue 5: Query is Too Slow

**Symptoms:**
- Query times out
- Takes >30 seconds

**Solutions:**

**1. Reduce time range**
```logql
# Bad - queries 7 days
{app="api"} [7d]

# Good - queries 1 hour
{app="api"} [1h]
```

**2. Add specific label filters**
```logql
# Bad - scans everything
{} |= "error"

# Good - scans only api logs
{app="api", environment="prod"} |= "error"
```

**3. Avoid expensive regex**
```logql
# Bad - complex regex
{app="api"} |~ ".*user.*logged.*in.*"

# Good - simple string match
{app="api"} |= "user logged in"
```

**4. Use metric queries for aggregations**
```logql
# Bad for large time ranges - returns all logs
{app="api"} | json

# Good - returns aggregated metrics
sum(rate({app="api"} [5m]))
```

---

## Performance Issues

### Issue 6: High Memory Usage

**Symptoms:**
- Loki container using >2GB RAM
- OOM kills

**Solutions:**

**Limit ingester memory:**
```yaml
# loki-config.yaml
limits_config:
  max_streams_per_user: 10000  # Reduce if needed
  ingestion_rate_mb: 10         # Limit MB/sec
  
ingester:
  chunk_target_size: 1048576    # 1MB chunks
  max_chunk_age: 1h             # Flush frequently
```

**Check for high cardinality:**
```bash
# Too many unique label combinations
# Bad: {requestId="abc123"}  # Creates millions of streams
# Good: {app="api"} | json | requestId="abc123"  # One stream, filter content
```

---

### Issue 7: Disk Space Issues

**Symptoms:**
- Loki fills disk
- Out of space errors

**Solutions:**

**Enable retention:**
```yaml
# loki-config.yaml
table_manager:
  retention_deletes_enabled: true
  retention_period: 168h  # 7 days
```

**Use object storage:**
```yaml
# loki-config.yaml
storage_config:
  aws:
    s3: s3://my-bucket/loki
    region: us-east-1
```

**Check current disk usage:**
```bash
docker exec loki du -sh /loki/*
```

---

## Application Issues

### Issue 8: Sample App Not Generating Logs

**Symptoms:**
- No logs from sample-app
- Container not running

**Diagnosis:**
```bash
# Check if container is running
docker ps | grep sample-app

# View container logs
docker logs sample-app

# Check for errors
docker logs sample-app --tail 50
```

**Common Fixes:**

**Node.js not installed:**
```bash
# Rebuild with correct image
docker-compose down
docker-compose up -d --build
```

**File permissions:**
```bash
chmod +x loki/02-getting-started/sample-app/index.js
```

---

### Issue 9: Labels Not Appearing

**Symptoms:**
- Logs appear but no labels
- All logs Under `{}`

**Cause:** Promtail not extracting labels

**Fix:**
```yaml
# promtail-config.yaml
scrape_configs:
  - job_name: docker
    docker_sd_configs:
      - host: unix:///var/run/docker.sock
    
    relabel_configs:
      # Ensure this section exists
      - source_labels: ['__meta_docker_container_label_app']
        target_label: 'app'
```

**Verify Docker labels:**
```yaml
# docker-compose.yml
sample-app:
  labels:
    app: "sample-app"  # This becomes {app="sample-app"}
```

---

## Parsing Issues

### Issue 10: JSON Not Parsing

**Symptoms:**
```logql
{app="sample-app"} | json
# No fields extracted
```

**Causes:**

**A) Logs aren't actually JSON**
```bash
# Check raw logs
docker logs sample-app --tail 10

# Should see:
{"level":"info", "message":"..."}

# NOT:
[INFO] Some message
```

**B) Invalid JSON**
```
# Missing quotes, trailing commas, etc.
```

**Fix:** Ensure app outputs valid JSON:
```javascript
console.log(JSON.stringify({level: "info", msg: "hello"}));
```

---

### Issue 11: Field Extraction Fails

**Symptoms:**
```logql
{app="api"} | json | level="error"
# Doesn't filter correctly
```

**Debug:**
```logql
# Step 1: See raw logs
{app="api"}

# Step 2: Parse JSON
{app="api"} | json

# Step 3: Format to see extracted fields
{app="api"} | json | line_format "{{.level}} {{.message}}"
```

**If fields don't appear:**
- Check field names match exactly (case-sensitive)
- Use `| json field="value"` for nested fields

---

## Network Issues

### Issue 12: Can't Access Grafana UI

**Symptoms:**
- `http://localhost:3000` times out
- Connection refused

**Solutions:**

**Check if running:**
```bash
docker ps | grep grafana
```

**Check port mapping:**
```bash
docker ps --format "table {{.Names}}\t{{.Ports}}" | grep grafana
# Should show: 0.0.0.0:3000->3000/tcp
```

**Check firewall:**
```bash
# macOS
sudo lsof -iTCP -sTCP:LISTEN -n -P | grep 3000

# Linux
sudo ufw allow 3000
```

**Try different port:**
```yaml
# docker-compose.yml
grafana:
  ports:
    - "3001:3000"  # Use 3001 instead
```

---

## Configuration Issues

### Issue 13: Config Changes Not Applied

**Symptoms:**
- Changed config but behavior unchanged

**Solution:**
```bash
# Restart services
docker-compose restart loki promtail grafana

# Or recreate containers
docker-compose down
docker-compose up -d
```

**Force reload:**
```bash
# Send HUP signal to reload config
docker exec loki kill -HUP 1
```

---

## Getting Help

### Collect Debug Info

```bash
# Loki version
docker exec loki /usr/bin/loki --version

# Check logs
docker logs loki --tail 100
docker logs promtail --tail 100
docker logs grafana --tail 100

# Check disk space
df -h

# Check memory
docker stats --no-stream
```

### Enable Debug Logging

```yaml
# loki-config.yaml
server:
  log_level: debug

# promtail-config.yaml
server:
  log_level: debug
```

---

## Quick Fixes Checklist

When things break, try these in order:

1. ✅ Check container status: `docker ps`
2. ✅ Check logs: `docker logs <container>`
3. ✅ Restart services: `docker-compose restart`
4. ✅ Verify configs: Look for typos
5. ✅ Test connectivity: `curl http://localhost:3100/ready`
6. ✅ Check time range in Grafana
7. ✅ Simplify query to test
8. ✅ Recreate containers: `docker-compose down && docker-compose up -d`

---

**Still stuck?** Check the official Loki documentation or join the Grafana community Slack!
