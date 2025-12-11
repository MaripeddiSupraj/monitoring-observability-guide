# 🔥 Real-World DevOps Scenarios

> **Production debugging patterns every DevOps engineer needs**

This guide shows you how to use Loki for actual production incidents and monitoring tasks.

---

## Scenario 1: 🚨 Production Incident - API Latency Spike

**Alert fired:** "API response time P95 exceeded 2000ms"

### Step 1: Check Error Rate
```logql
# Are we seeing more errors?
(
  sum(rate({app="api", environment="prod"} | json | level="error" [5m]))
  /
  sum(rate({app="api", environment="prod"} [5m]))
) * 100
```

### Step 2: Find Slow Endpoints
```logql
# Top 10 slowest endpoints
topk(10,
  avg by (endpoint) (
    avg_over_time(
      {app="api", environment="prod"} 
        | json 
        | unwrap response_time [5m]
    )
  )
)
```

### Step 3: Identify Failing Requests
```logql
# Show slow requests with details
{app="api", environment="prod"} 
  | json 
  | response_time > 2000
  | line_format "{{.timestamp}} | {{.endpoint}} | {{.response_time}}ms | User: {{.user_id}} | Status: {{.status_code}}"
```

### Step 4: Check for Patterns
```logql
# Group by failure reason
sum by (error_message) (
  count_over_time(
    {app="api", environment="prod"} 
      | json 
      | status_code=~"5.." [15m]
  )
)
```

### Step 5: Correlate with Dependencies
```logql
# Check database timeouts
{app="api", environment="prod"} 
  | json 
  | component="database"
  |= "timeout"
  | line_format "{{.query_type}} query timed out after {{.timeout_ms}}ms"
```

---

## Scenario 2: 🔍 Debugging User-Reported Issue

**Report:** "User ID 42 can't complete checkout"

### Find User's Journey
```logql
# Trace all actions for user
{app=~"api|web|payment", environment="prod"} 
  | json 
  | user_id="42"
  | line_format "{{.timestamp}} | {{.app}} | {{.action}} | {{.status}}"
```

### Check Payment Service Errors
```logql
{app="payment", environment="prod"} 
  | json 
  | user_id="42"
  | level="error"
  | line_format "⚠️  {{.error_type}}: {{.message}}"
```

### Find Related Transactions
```logql
# Use transaction ID to track across services
{environment="prod"} 
  | json 
  | transaction_id="txn_abc123"
  | line_format "{{.app}} | {{.level}} | {{.message}}"
```

---

## Scenario 3: 📊 SLI/SLO Monitoring

### Availability SLI (99.9% uptime)
```logql
# Successful requests / Total requests
(
  sum(rate({app="api", environment="prod"} | json | status_code=~"2..|3.." [5m]))
  /
  sum(rate({app="api", environment="prod"} [5m]))
) * 100
```

**Alert when < 99.9%**

### Latency SLI (95% under 500ms)
```logql
# P95 latency
histogram_quantile(0.95,
  sum by (le) (
    rate({app="api", environment="prod"} 
      | json 
      | unwrap response_time [5m]
    )
  )
)
```

### Error Budget Burn Rate
```logql
# How fast are we burning error budget?
(
  sum(rate({app="api", environment="prod"} | json | status_code=~"5.." [1h]))
  /
  sum(rate({app="api", environment="prod"} [1h]))
) > 0.001  # 0.1% error rate threshold
```

---

## Scenario 4: 🔐 Security: Detect Suspicious Activity

### Failed Login Attempts
```logql
# Users with >5 failed logins in 5min
topk(20,
  sum by (user_id, ip_address) (
    count_over_time(
      {app="auth", environment="prod"} 
        | json 
        | action="login"
        | status="failed" [5m]
    )
  )
) > 5
```

### Unusual Access Patterns
```logql
# API calls from new countries
{app="api", environment="prod"} 
  | json 
  | country!~"US|CA|GB"  # Your normal countries
  | line_format "⚠️  Access from {{.country}} | IP: {{.ip}} | User: {{.user_id}}"
```

### Admin Action Audit
```logql
# Track all admin actions
{app=~".*", environment="prod"} 
  | json 
  | role="admin"
  | action!="read"
  | line_format "🔑 {{.user}} performed {{.action}} on {{.resource}}"
```

---

## Scenario 5: 💰 Cost Optimization

### Find Noisy Services
```logql
# Which services log the most?
topk(10,
  sum by (app) (
    bytes_over_time({environment="prod"} [24h])
  )
)
```

### Reduce Log Volume
```logql
# Find debug logs still enabled in production
{environment="prod"} 
  | json 
  | level="debug"
  | line_format "❌ {{.app}} has debug logging enabled!"
```

### Identify Log Storms
```logql
# Detect sudden log volume spikes
(
  rate({app="api", environment="prod"} [5m])
  /
  rate({app="api", environment="prod"} [5m] offset 1h)
) > 3  # 3x increase
```

---

## Scenario 6: 🐛 Application Debugging

### Find Memory Leaks
```logql
# Track memory usage patterns
{app="api", environment="prod"} 
  | json 
  | metric_name="memory_usage"
  | unwrap metric_value
  | line_format "Memory: {{.metric_value}}MB at {{.timestamp}}"
```

### Database Query Performance
```logql
# Slow database queries
{app="api", environment="prod"} 
  | json 
  | component="database"
  | query_duration > 1000
  | line_format "🐌 {{.query_type}} took {{.query_duration}}ms | {{.query_sql}}"
```

### API Rate Limiting
```logql
# Which clients are hitting rate limits?
topk(10,
  sum by (client_id, api_key) (
    count_over_time(
      {app="api", environment="prod"} 
        | json 
        | status_code="429" [1h]
    )
  )
)
```

---

## Scenario 7: 📦 Deployment Validation

### Post-Deployment Error Check
```logql
# Compare error rate before/after deployment
(
  sum(rate({app="api", environment="prod", version="v2.1.0"} | json | level="error" [10m]))
  /
  sum(rate({app="api", environment="prod", version="v2.0.0"} | json | level="error" [10m] offset 1h))
) > 1.5  # 50% increase in errors = rollback
```

### New Version Logs
```logql
# Monitor new deployment
{app="api", environment="prod", version="v2.1.0"} 
  | json 
  | level=~"error|fatal"
  | line_format "🚨 New version error: {{.message}}"
```

### Canary Analysis
```logql
# Compare canary vs stable
sum by (version) (
  rate({app="api", environment="prod", deployment_type="canary"} | json | level="error" [5m])
)
```

---

## Scenario 8: 🏗️ Infrastructure Issues

### Container Restart Detection
```logql
# Find pods restarting
{namespace="production"} 
  |= "restarting" 
  | json 
  | line_format "⚠️  {{.pod}} restarted | Reason: {{.restart_reason}}"
```

### Disk Space Warnings
```logql
{environment="prod"} 
  | json 
  | metric_name="disk_usage_percent"
  | unwrap metric_value > 85
  | line_format "💾 {{.host}} disk at {{.metric_value}}%"
```

### Network Errors
```logql
{app=~".*", environment="prod"} 
  | json 
  |~ "connection refused|timeout|network unreachable"
  | line_format "🌐 Network issue: {{.message}} | Service: {{.app}}"
```

---

## Scenario 9: 🧪 CI/CD Pipeline Monitoring

### Failed Build Detection
```logql
{app="jenkins", job_type="build"} 
  | json 
  | status="failed"
  | line_format "❌ Build failed: {{.project}} | Branch: {{.branch}} | Error: {{.error}}"
```

### Deployment Duration
```logql
# Track deployment times
avg by (environment) (
  avg_over_time(
    {app="argocd"} 
      | json 
      | event="deployment_complete"
      | unwrap duration_seconds [24h]
  )
)
```

### Test Failures
```logql
{app="test-runner"} 
  | json 
  | test_status="failed"
  | line_format "🧪 Test failed: {{.test_name}} | {{.failure_reason}}"
```

---

## Scenario 10: 📈 Business Metrics

### Revenue-Impacting Errors
```logql
# Payment failures
sum(
  count_over_time(
    {app="payment", environment="prod"} 
      | json 
      | status="failed" [1h]
  )
) * 50  # Assume $50 average transaction
```

### User Conversion Tracking
```logql
# Conversion funnel
sum by (action) (
  count_over_time(
    {app="web", environment="prod"} 
      | json 
      | action=~"view_product|add_to_cart|checkout|purchase" [1h]
  )
)
```

### Feature Usage
```logql
# Track new feature adoption
sum(
  count_over_time(
    {app="web"} 
      | json 
      | feature="new_dashboard" [24h]
  )
)
```

---

## Pro Tips for Production

### 1. Use Structured Logging
```javascript
// ✅ Good
logger.info("Order completed", {
  orderId: "12345",
  userId: "abc",
  amount: 99.99,
  duration: 234
});

// ❌ Bad
logger.info("Order 12345 completed for user abc");
```

### 2. Add Context Labels
```yaml
# Promtail config
labels:
  environment: prod
  region: us-east-1
  team: platform
  criticality: high
```

### 3. Set Up Alerts
```yaml
groups:
  - name: api-slo
    rules:
      - alert: HighErrorRate
        expr: |
          (sum(rate({app="api"} | json | level="error" [5m]))
           / sum(rate({app="api"} [5m]))) > 0.05
        for: 5m
        annotations:
          summary: "Error rate above 5%"
```

---

## Dashboard Examples

### Golden Signals Dashboard

**Queries:**

1. **Latency** (P50, P95, P99)
2. **Traffic** (requests/sec)
3. **Errors** (error rate %)
4. **Saturation** (resource usage)

### On-Call Dashboard

**Panels:**
- Recent errors (last 15min)
- Failed deployments
- Service health checks
- Alert history

---

**These are the queries you'll use every day as a DevOps engineer!** Bookmark this page.
