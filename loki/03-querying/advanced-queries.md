# 🚀 Advanced LogQL: Metrics & Aggregations

Take your LogQL skills to the next level with metric queries, aggregations, and advanced patterns!

## Log Queries vs Metric Queries

### Log Queries
Return actual log lines:
```logql
{app="api"} |= "error"
```
**Output:** Individual log entries

### Metric Queries
Return numerical time series:
```logql
rate({app="api"}[5m])
```
**Output:** Graph of log rate over time

---

## Metric Query Types

### 1. **Rate Queries**
Calculate logs per second.

**Basic rate:**
```logql
rate({app="sample-app"}[1m])
```
Shows logs/second over 1-minute intervals.

**Filtered rate:**
```logql
rate({app="sample-app"} |= "error" [5m])
```
Error logs per second.

**Use case:** Track traffic, error rates

---

### 2. **Count Over Time**
Count logs in time buckets.

```logql
count_over_time({app="sample-app"} [5m])
```
Total logs every 5 minutes.

**With filters:**
```logql
count_over_time({app="sample-app"} | json | level="error" [1h])
```
Error count per hour.

---

### 3. **Bytes Over Time**
Measure log volume (bytes).

```logql
bytes_over_time({app="sample-app"} [10m])
```

**Use case:** Monitor log volume, detect log storms

---

### 4. **Avg, Min, Max**
Statistical functions on parsed numeric fields.

**Average duration:**
```logql
avg_over_time(
  {app="sample-app"} 
    | json 
    | unwrap duration [5m]
)
```

**Max duration:**
```logql
max_over_time(
  {app="sample-app"} 
    | json 
    | unwrap duration [5m]
)
```

**`unwrap`** extracts numeric values from logs.

---

## Aggregation Functions

### Sum
```logql
sum(rate({app=~"api|web"} [5m]))
```
Total log rate across multiple apps.

### Sum by Label
```logql
sum by (level) (
  count_over_time({app="sample-app"} | json [5m])
)
```
Count logs grouped by level (info, warn, error).

### Count
```logql
count(rate({environment="prod"} [5m]))
```
Number of unique streams.

### Top N
```logql
topk(5, 
  sum by (userId) (
    count_over_time({app="sample-app"} | json [1h])
  )
)
```
Top 5 users by log volume.

### Bottom N
```logql
bottomk(3, rate({app="api"} [5m]))
```

---

## Advanced Patterns

### Pattern 1: Error Rate Percentage
```logql
(
  sum(rate({app="api"} | json | level="error" [5m]))
  /
  sum(rate({app="api"} [5m]))
) * 100
```
**Output:** Error rate as a percentage

---

### Pattern 2: P95 Latency
```logql
quantile_over_time(0.95,
  {app="api"} 
    | json 
    | unwrap duration [5m]
)
```
**Output:** 95th percentile request duration

---

### Pattern 3: Log Volume by Container
```logql
sum by (container) (
  bytes_over_time({namespace="production"} [1h])
)
```
**Output:** Which containers produce most logs

---

### Pattern 4: Unique User Count
```logql
count(
  count by (userId) (
    {app="sample-app"} | json
  )
)
```
Approximate unique users (cardinality).

---

### Pattern 5: Error Spike Detection
```logql
(
  rate({app="api"} |= "error" [5m])
  /
  rate({app="api"} |= "error" [5m] offset 1h)
) > 2
```
Alert when error rate is 2x higher than 1 hour ago.

---

## Complex Filters

### Chaining Filters
```logql
{app="api"} 
  | json
  | level="error"
  | message =~ "timeout|unavailable"
  | duration > 1000
```

### Label Format
Create new labels from fields:
```logql
{app="api"} 
  | json
  | label_format severity="{{.level}}", user="{{.userId}}"
```

### Drop Labels
Remove labels to reduce cardinality:
```logql
{app="api"} | label_format requestId=""
```

---

## Working with Multi-line Logs

Stack traces and multi-line logs:

```logql
{app="api"} 
  | json
  | line_format "{{.message}}"
  |= "Exception"
```

**Extract stack traces:**
```logql
{app="api"} 
  | regexp "(?P<exception>\\w+Exception: .+?\\n(?:.*\\n)*?\\tat)"
```

---

## Practical Examples

### Example 1: API Endpoint Performance
```logql
avg by (endpoint) (
  avg_over_time(
    {app="api"} 
      | json 
      | unwrap response_time [5m]
  )
)
```
Average response time per endpoint.

---

### Example 2: Failed Login Attempts
```logql
sum by (userId) (
  count_over_time(
    {app="auth"} 
      | json 
      | action="login" 
      | status="failed" [24h]
  )
)
```
Failed logins per user in last 24h.

---

### Example 3: Database Query Analysis
```logql
topk(10,
  sum by (query_type) (
    count_over_time(
      {app="api"} 
        | json 
        | component="database" [1h]
    )
  )
)
```
Top 10 most frequent database queries.

---

### Example 4: SLO Monitoring
```logql
# Availability (uptime)
(
  sum(rate({app="api"} | json | status_code=~"2.." [5m]))
  /
  sum(rate({app="api"} [5m]))
) >= 0.99
```
Track 99% availability SLO.

---

## Query Optimization

### 🎯 Optimization Strategies

**1. Use Precise Time Ranges**
```logql
# Good
{app="api"} [5m]

# Bad
{app="api"} [7d]
```

**2. Filter Early**
```logql
# Good
{app="api", level="error"} | json

# Bad
{app="api"} | json | level="error"
```

**3. Avoid High-Cardinality Labels**
```logql
# Bad - creates too many streams
{requestId="..."} 

# Good - use labels strategically
{app="api"} | json | requestId="..."
```

**4. Use Aggregations**
```logql
# Good - reduces data
sum(rate({app="api"} [5m]))

# Bad - returns all streams
rate({app="api"} [5m])
```

---

## Query Templates

### Template 1: Service Health Dashboard
```logql
# Total Requests
sum(rate({app="api"} [5m]))

# Error Rate %
(sum(rate({app="api"} |= "error" [5m])) / sum(rate({app="api"} [5m]))) * 100

# P95 Latency
quantile_over_time(0.95, {app="api"} | json | unwrap duration [5m])

# Top Errors
topk(5, sum by (error_type) (count_over_time({app="api"} |= "error" [1h])))
```

---

### Template 2: User Behavior Analysis
```logql
# Active Users
count(count by (userId) ({app="web"} | json [15m]))

# Top Actions
topk(10, sum by (action) (count_over_time({app="web"} | json [1h])))

# Conversion Funnel
sum by (action) (count_over_time({app="web"} | json | action=~"view|cart|checkout|purchase" [1h]))
```

---

## Alerting Queries

### Alert 1: High Error Rate
```logql
(
  sum(rate({app="api"} | json | level="error" [5m]))
  / 
  sum(rate({app="api"} [5m]))
) > 0.05
```
Alert when >5% errors.

---

### Alert 2: No Logs
```logql
absent_over_time({app="api"} [5m])
```
Alert when app stops logging (potential crash).

---

### Alert 3: High Latency
```logql
quantile_over_time(0.99,
  {app="api"} | json | unwrap duration [5m]
) > 2000
```
Alert when P99 latency >2000ms.

---

## Pro Tips

### 💡 Tip 1: Test Incrementally
Build complex queries step by step:
```logql
# Step 1
{app="api"}

# Step 2
{app="api"} | json

# Step 3
{app="api"} | json | level="error"

# Step 4
sum by (error_type) (count_over_time({app="api"} | json | level="error" [1h]))
```

### 💡 Tip 2: Save Common Queries
Save frequently-used queries in Grafana for quick access.

### 💡 Tip 3: Use Variables
Create Grafana dashboard variables:
```
$app = api|web|worker
$environment = prod|staging

Query: {app=~"$app", environment="$environment"}
```

---

**Next**: [Grafana Integration →](../04-grafana-integration/setup.md)
