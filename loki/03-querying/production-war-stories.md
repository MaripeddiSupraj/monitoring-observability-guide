# 🔥 Production War Stories: Real Incidents & Solutions

> **Learn from actual production incidents** - Complete debugging walkthroughs with queries, findings, and resolutions.

These are real scenarios based on production systems. Each includes the timeline, investigation steps, and how Loki helped solve the problem.

---

## 🚨 Incident #1: The Midnight Database Timeout Storm

### **Context**
- **Time:** 2:47 AM Saturday
- **Alert:** "Database connection pool exhausted - 150+ requests waiting"
- **Impact:** API response time P95: 8 seconds (SLO: 500ms)
- **Severity:** SEV-1 (Revenue impacting)

### **Initial Investigation (2:47 AM)**

**First query - Check error rate:**
```logql
# Did errors spike suddenly?
sum(rate({app="api", environment="prod"} | json | level="error" [5m]))
```
**Finding:** Errors jumped from 2/sec to 47/sec at 2:43 AM ⚠️

---

### **Step 1: Identify the Problem (2:50 AM)**

**Query - What kind of errors?**
```logql
{app="api", environment="prod"} 
  | json 
  | level="error"
  | line_format "{{.errorType}} | {{.endpoint}}"
```

**Output:**
```
database_timeout | /api/orders
database_timeout | /api/checkout
database_timeout | /api/users
connection_pool_exhausted | /api/products
```

**Finding:** Database timeouts across ALL endpoints - not isolated to one feature.

---

### **Step 2: When Did It Start? (2:52 AM)**

**Query - Timeline analysis:**
```logql
sum by (errorType) (
  count_over_time({app="api", environment="prod"} | json | level="error" [1m])
)
```

**Finding:** Spike started at **exactly 2:43:15 AM** - very sudden, not gradual.

---

### **Step 3: What Changed? (2:55 AM)**

**Query - Recent deployments:**
```logql
{app="deployment-tracker"} 
  | json 
  | timestamp > "2024-12-11T02:00:00Z"
  | line_format "{{.service}} deployed {{.version}} at {{.timestamp}}"
```

**Output:**
```
payment-service deployed v3.2.1 at 2024-12-11T02:43:00Z
```

**💡 AHA MOMENT:** Payment service deployed 15 seconds before errors started!

---

### **Step 4: Investigate Payment Service (2:58 AM)**

**Query - Payment service logs:**
```logql
{app="payment-service", environment="prod"} 
  | json 
  | level=~"error|warn"
  | line_format "{{.level}} | {{.message}}"
```

**Output:**
```
WARN | Database connection pool size increased to 500
WARN | Opening 500 connections to database
ERROR | Connection acquisition timeout
```

**🔍 ROOT CAUSE FOUND:** Payment service v3.2.1 had a config bug:
- Old config: `maxConnections: 50`
- New config: `maxConnections: 500` (typo - should be 50)
- This exhausted the database connection pool!

---

### **Step 5: Verify Impact Scope (3:00 AM)**

**Query - Which users affected?**
```logql
topk(20,
  sum by (userId) (
    count_over_time({app="api"} | json | status_code=~"5.." [15m])
  )
)
```

**Finding:** 1,247 unique users received errors. 23 payment failures 💸

---

### **Resolution (3:05 AM)**

**Action:** Rolled back payment-service to v3.2.0

**Verification query:**
```logql
sum(rate({app="api", environment="prod"} | json | level="error" [1m]))
```

**Result:** Errors dropped from 47/sec to 2/sec within 30 seconds ✅

---

### **Post-Incident Analysis**

**Total Duration:** 22 minutes  
**Revenue Impact:** $1,150 (23 failed payments × $50 avg)  
**Users Affected:** 1,247

**Queries That Saved Us:**
1. Error rate trend - spotted the spike
2. Error types - identified database issue
3. Timeline - pinpointed exact start time
4. Deployment logs - found the culprit
5. User impact - quantified damage

**Prevention:**
- Added database connection validation to CI/CD
- Created alert: "Connection pool >80% → auto-rollback"
- Updated runbook with these exact queries

---

## 🐛 Incident #2: The Silent Data Corruption

### **Context**
- **Time:** 11:23 AM Thursday
- **Discovery:** Customer support ticket: "Orders showing wrong prices"
- **Impact:** 15% of orders in last 2 hours had incorrect totals
- **Severity:** SEV-2 (Data integrity)

### **Investigation (11:30 AM)**

**Query - Find pricing errors:**
```logql
{app="order-service", environment="prod"} 
  | json 
  | action="calculate_total"
  | line_format "OrderID: {{.orderId}} | Expected: ${{.expectedTotal}} | Actual: ${{.calculatedTotal}}"
```

**Sample output:**
```
OrderID: 45231 | Expected: $129.99 | Actual: $12.99
OrderID: 45234 | Expected: $89.50 | Actual: $8.95
```

**Pattern:** All wrong prices are **10x too low** - decimal point issue!

---

### **Step 1: Trace the Bug (11:35 AM)**

**Query - When did it start?**
```logql
{app="order-service"} 
  | json 
  | calculatedTotal != expectedTotal
```

**Finding:** First occurrence at 9:47 AM - 1 hour 45 minutes ago

---

### **Step 2: Correlate with Changes (11:40 AM)**

**Query - Recent code changes:**
```logql
{app="git-webhook"} 
  | json 
  | repository="order-service"
  | timestamp > "2024-12-11T09:00:00Z"
  | line_format "{{.author}} | {{.commit_message}}"
```

**Output:**
```
john.doe | Fix: Convert prices to cents for calculation
```

**Query - Check calculation logic:**
```logql
{app="order-service"} 
  | json 
  | component="price_calculator"
  | line_format "Input: {{.priceInput}} | Output: {{.priceOutput}}"
```

**Root Cause:** Developer converted to cents but forgot to divide back to dollars!

```javascript
// Bug: Forgot to divide by 100
const total = items.reduce((sum, item) => sum + (item.price * 100), 0);
// Should be:
const total = items.reduce((sum, item) => sum + (item.price * 100), 0) / 100;
```

---

### **Step 3: Identify Affected Orders (11:50 AM)**

**Query - Count impacted orders:**
```logql
sum(
  count_over_time({app="order-service"} 
    | json 
    | calculatedTotal != expectedTotal [3h]
  )
)
```

**Result:** 342 orders affected 😱

**Query - Calculate revenue loss:**
```logql
{app="order-service"} 
  | json 
  | calculatedTotal != expectedTotal
  | line_format "Loss: ${{.expectedTotal - .calculatedTotal}}"
```

**Total Loss:** ~$34,000 in undercharged orders

---

### **Resolution (12:15 PM)**

1. **Hotfix deployed:** Fixed calculation bug
2. **Data correction:** Script to recalculate and charge difference
3. **Customer communication:** Email to affected customers

**Verification:**
```logql
{app="order-service"} 
  | json 
  | version="v4.5.1-hotfix"
  | calculatedTotal != expectedTotal
```

**Result:** Zero mismatches ✅

---

### **Learnings**

**How Loki Helped:**
- Traced exact start time (9:47 AM)
- Found pattern (10x decimal error)
- Identified all 342 affected orders
- Linked to exact code commit

**Prevention Added:**
- Unit tests for decimal handling
- Alert: `calculatedTotal != expectedTotal` → immediate page
- Pre-deployment validation with real data

---

## ⚡ Incident #3: The DDoS That Wasn't

### **Context**
- **Time:** 3:12 PM Monday
- **Alert:** "Rate limiting triggered - 10,000 req/sec from single IP"
- **Status:** API gateway blocking 95% of traffic
- **Severity:** SEV-1 (Service disruption)

### **Investigation (3:15 PM)**

**Query - Check traffic pattern:**
```logql
{app="api-gateway"} 
  | json 
  | status_code="429"
  | line_format "IP: {{.ip}} | Path: {{.path}} | User-Agent: {{.user_agent}}"
```

**Output:**
```
IP: 10.0.45.23 | Path: /api/health | User-Agent: kube-probe/1.25
IP: 10.0.45.23 | Path: /api/health | User-Agent: kube-probe/1.25
IP: 10.0.45.23 | Path: /api/health | User-Agent: kube-probe/1.25
```

**🤔 Wait...** That's a Kubernetes internal IP!

---

### **Step 1: Identify the Source (3:18 PM)**

**Query - What's hitting us?**
```logql
{app="api-gateway"} 
  | json 
  | path="/api/health"
  | line_format "{{.user_agent}}"
```

**Finding:** All from `kube-probe` - Kubernetes health checks!

---

### **Step 2: Why So Many? (3:20 PM)**

**Query - Count health checks:**
```logql
sum(rate({app="api-gateway"} | json | path="/api/health" [1m]))
```

**Result:** 12,000 requests per second (before: ~10/sec)

**Query - Check Kubernetes events:**
```logql
{namespace="production", component="kube-controller"} 
  | json 
  |= "scaled"
  | line_format "{{.deployment}} scaled to {{.replicas}} replicas"
```

**Output:**
```
api-gateway scaled to 500 replicas
```

**ROOT CAUSE:** Auto-scaler went haywire!
- Normal: 10 pods × 1 health check/sec = 10 req/sec  
- Bug: 500 pods × 24 health checks/sec = **12,000 req/sec**

---

### **Step 3: Why Did Auto-scaler Trigger? (3:25 PM)**

**Query - Check CPU metrics in logs:**
```logql
{app="api-gateway"} 
  | json 
  | metric_name="cpu_usage"
  | unwrap metric_value
```

**Finding:** CPU spiked to 98% at 3:10 PM

**Query - What caused CPU spike?**
```logql
{app="api-gateway"} 
  | json 
  | timestamp > "2024-12-11T15:05:00Z" 
  | timestamp < "2024-12-11T15:12:00Z"
  | line_format "{{.endpoint}} | {{.response_time}}ms"
```

**Output:**
```
/api/reports/export | 45000ms
/api/reports/export | 52000ms
/api/reports/export | 48000ms
```

**ACTUAL ROOT CAUSE:** Large report export saturated CPU → auto-scaler triggered → health checks overwhelmed system!

---

### **Resolution (3:30 PM)**

**Actions:**
1. Manually scaled down to 20 pods
2. Killed long-running report exports
3. Temporarily disabled auto-scaler

**Verification:**
```logql
sum(rate({app="api-gateway"} [1m]))
```

**Result:** Traffic back to normal 200 req/sec ✅

---

### **Learnings**

**The "Attack" Was Actually:**
- NOT a DDoS attack
- Kubernetes auto-scaler feedback loop
- Triggered by expensive report exports

**Loki Investigation Flow:**
1. Identified traffic source (Kubernetes probes)
2. Found scaling event (500 replicas)
3. Traced back to CPU spike
4. Pinpointed slow report exports

**Fixes Implemented:**
- Health check endpoint exempt from rate limiting
- Max auto-scale limit: 50 pods
- Async job queue for report exports
- Alert: "Unusual scaling activity"

---

## 🔒 Incident #4: The Credential Leak

### **Context**
- **Time:** 7:45 PM Friday
- **Source:** Security scan alert: "API keys in application logs"
- **Impact:** Potential data breach
- **Severity:** SEV-1 (Security)

### **Investigation (7:50 PM)**

**Query - Search for API keys:**
```logql
{environment="prod"} 
  |~ "api[_-]?key|secret|password|token"
  | line_format "{{.message}}"
```

**Output (REDACTED):**
```
ERROR | Failed to authenticate: api_key=sk_live_4fK9... <-- ⚠️ EXPOSED!
DEBUG | Connecting to DB: password=MyS3cr3tP@ss <-- ⚠️ EXPOSED!
INFO | OAuth token: Bearer eyJhbGc... <-- ⚠️ EXPOSED!
```

**😱 CRITICAL:** Secrets being logged in plain text!

---

### **Step 1: Find All Leaks (7:55 PM)**

**Query - Count exposed secrets:**
```logql
sum by (app, level) (
  count_over_time({environment="prod"} 
    |~ "api[_-]?key|secret|password|token" [24h]
  )
)
```

**Finding:**
- `checkout-service`: 2,341 leaks
- `auth-service`: 856 leaks
- `payment-service`: 445 leaks

---

### **Step 2: Which Secrets? (8:00 PM)**

**Query - Identify types:**
```logql
{environment="prod"} 
  |~ "api[_-]?key|secret|password|token"
  | json
  | line_format "{{.app}} | {{.component}} | Type: {{.secret_type}}"
```

**Exposed credentials:**
- ✅ Stripe API keys (live mode)
- ✅ Database passwords
- ✅ OAuth tokens
- ✅ JWT secrets

---

### **Step 3: When Did This Start? (8:05 PM)**

**Query - Timeline:**
```logql
{app="checkout-service"} 
  |~ "api_key="
  | line_format "{{.timestamp}}"
```

**First occurrence:** 6 months ago 😱

**Finding:** This has been happening for **6 MONTHS** - not a new issue!

---

### **Step 4: Scope of Exposure (8:10 PM)**

**Query - Where are logs stored?**
```logql
{app="loki"} 
  | json 
  | component="storage"
  | line_format "Backend: {{.storage_backend}}"
```

**Storage:** S3 bucket with NO encryption and PUBLIC read access 🚨

**Impact Assessment:**
- Logs accessible to anyone with bucket URL
- Contains 6 months of secrets
- Potential unauthorized access to all services

---

### **Immediate Response (8:15 PM)**

**Actions:**
1. **Rotate ALL credentials** immediately
2. **Make S3 bucket private**
3. **Enable encryption at rest**
4. **Purge old logs** with secrets

**Verification - Scan new logs:**
```logql
{environment="prod"} 
  | json 
  | timestamp > "2024-12-11T20:15:00Z"
  |~ "api[_-]?key|secret|password"
```

**Result:** Zero matches ✅

---

###**Root Cause Analysis (Next Day)**

**Query - Find the code:**
```logql
{app="checkout-service"} 
  | json 
  | component="payment"
  | line_format "File: {{.file}} | Line: {{.line}}"
```

**Buggy code:**
```javascript
// DON'T DO THIS!
logger.error(`API auth failed`, { apiKey: process.env.STRIPE_KEY });

// CORRECT:
logger.error(`API auth failed`, { keyPrefix: process.env.STRIPE_KEY.slice(0,8) });
```

---

### **Long-term Fixes**

1. **Log sanitization library** - auto-redact secrets
2. **Pre-commit hooks** - block commits with secrets
3. **Loki pipeline** - regex filter to scrub secrets
4. **Security scanning** - daily scans for exposed credentials

**Promtail pipeline to redact:**
```yaml
pipeline_stages:
  - replace:
      expression: '(api[_-]?key|password|token)([=:]\s*)([^\s]+)'
      replace: '$1$2***REDACTED***'
```

---

## 💡 Production Debugging Principles

### **The Loki Investigation Pattern**

Every incident follows this flow:

1. **📊 Quantify** - How bad is it? (error rate, user impact)
2. **⏰ Timeline** - When did it start? When did it change?
3. **🔍 Pattern** - What's common across failures?
4. **🎯 Correlation** - What else happened at that time?
5. **🔬 Root Cause** - Follow the trail to the source
6. **✅ Verify** - Confirm fix worked

### **Essential Query Patterns**

```logql
# 1. Error rate trend
sum(rate({app="X"} | json | level="error" [5m]))

# 2. Top errors by type
topk(10, sum by (errorType) (count_over_time({app="X"} | json [1h])))

# 3. Timeline analysis
sum by (level) (count_over_time({app="X"} | json [1m]))

# 4. User impact
count(count by (userId) ({app="X"} | json | status_code=~"5.."))

# 5. Deployment correlation
{app="deployment"} | json | timestamp > "TIME"
```

---

## 🎯 Key Takeaways

**What Made These Investigations Successful:**

✅ **Structured logging** - JSON with consistent fields  
✅ **Trace IDs** - Follow requests across services  
✅ **Deployment tracking** - Link errors to changes  
✅ **Business context** - Calculate revenue impact  
✅ **Timeline precision** - Minute-level accuracy

**Loki's Superpowers:**

- Query 6 months of logs in seconds
- Correlate across all services
- No need to pre-define what to index
- Cost-effective long-term retention

---

**These are real patterns from real incidents. Master these, and you're ready for production on-call! 🚀**
