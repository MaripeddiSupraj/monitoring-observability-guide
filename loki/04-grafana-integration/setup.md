# 📊 Grafana Integration

Visualize your Loki logs with beautiful dashboards, powerful queries, and real-time monitoring!

## Quick Setup

If you're using our Docker Compose setup, Grafana is already configured! 🎉

Just open [http://localhost:3000](http://localhost:3000) and login with `admin` / `admin`.

## Manual Loki Data Source Setup

If setting up Grafana separately:

### Step 1: Add Data Source
1. Go to **Configuration** (⚙️) → **Data Sources**
2. Click **Add data source**
3. Select **Loki**

### Step 2: Configure Connection
```
Name: Loki
URL: http://loki:3100
```

If Loki is on a different host:
```
URL: http://<loki-host>:3100
```

### Step 3: Test & Save
Click **Save & Test** → Should see "Data source connected and labels found"

---

## Using the Explore View

**Explore** is perfect for:
- Ad-hoc log queries
- Troubleshooting issues
- Learning LogQL

### Open Explore
Click the **compass icon** (🧭) in the left sidebar.

### Run Your First Query

1. **Select Loki** data source (top dropdown)
2. **Enter query**:
   ```logql
   {app="sample-app"}
   ```
3. **Click "Run Query"**

### Explore Features

**📊 Log Browser**
- Click "Log browser" button
- Select labels from dropdowns
- Grafana builds query for you

**🕐 Time Range**
- Top right: "Last 1 hour", "Last 6 hours", etc.
- Or custom "From → To"

**🎨 Log Formatting**
- Click on a log line to expand
- JSON logs are syntax-highlighted
- Click fields to filter by them

**📥 Live Tail**
- Click "Live" button (top right)
- See logs streaming in real-time
- Great for debugging

---

## Building Dashboards

### Create a Dashboard

1. **➕ Icon** → **Dashboard**
2. **Add new panel**
3. **Select Loki** data source

### Panel Types

#### 1. **Logs Panel**
Shows individual log lines.

**Query:**
```logql
{app="sample-app"} | json | level="error"
```

**Visualization:** Logs

**Options:**
- Show time
- Show labels
- Wrap lines
- Deduplication

---

#### 2. **Time Series Panel**
Graph metrics over time.

**Query:**
```logql
sum(rate({app="sample-app"} [1m]))
```

**Visualization:** Time series

**Use for:**
- Request rates
- Error rates
- Latency trends

---

#### 3. **Stat Panel**
Single number summary.

**Query:**
```logql
sum(count_over_time({app="sample-app"} | json | level="error" [24h]))
```

**Visualization:** Stat

**Shows:** Total errors in last 24h

---

#### 4. **Bar Chart**
Compare categories.

**Query:**
```logql
sum by (level) (count_over_time({app="sample-app"} | json [1h]))
```

**Visualization:** Bar chart

**Shows:** Log count by level (info, warn, error)

---

#### 5. **Table Panel**
Structured data view.

**Query:**
```logql
topk(10,
  sum by (userId) (
    count_over_time({app="sample-app"} | json [1h])
  )
)
```

**Visualization:** Table

**Shows:** Top 10 users by activity

---

## Dashboard Templates

### Template 1: Application Overview

**Panels:**

1. **Total Requests** (Stat)
   ```logql
   sum(count_over_time({app="sample-app"} [24h]))
   ```

2. **Request Rate** (Time Series)
   ```logql
   sum(rate({app="sample-app"} [1m]))
   ```

3. **Error Rate %** (Time Series)
   ```logql
   (sum(rate({app="sample-app"} | json | level="error" [5m])) 
    / sum(rate({app="sample-app"} [5m]))) * 100
   ```

4. **Log Levels** (Pie Chart)
   ```logql
   sum by (level) (count_over_time({app="sample-app"} | json [1h]))
   ```

5. **Recent Errors** (Logs)
   ```logql
   {app="sample-app"} | json | level="error"
   ```

---

### Template 2: Performance Dashboard

**Panels:**

1. **P50/P95/P99 Latency** (Time Series)
   ```logql
   quantile_over_time(0.50, {app="api"} | json | unwrap duration [5m])
   quantile_over_time(0.95, {app="api"} | json | unwrap duration [5m])
   quantile_over_time(0.99, {app="api"} | json | unwrap duration [5m])
   ```

2. **Slow Requests** (Table)
   ```logql
   topk(20,
     max_over_time({app="api"} | json | unwrap duration [5m])
   )
   ```

3. **Request Duration Heatmap** (Heatmap)
   ```logql
   sum by (le) (rate({app="api"} | json | unwrap duration [5m]))
   ```

---

## Dashboard Variables

Variables make dashboards dynamic and reusable!

### Create a Variable

1. **Dashboard settings** (⚙️)
2. **Variables** → **Add variable**

### Example: App Selector

**Type:** Query

**Query:**
```logql
label_values(app)
```

**Name:** `app`

**Usage in queries:**
```logql
{app="$app"}
```

Now you have a dropdown to select different apps!

---

### Multiple Variables

**Environment:**
```logql
label_values(environment)
```

**Level:**
```logql
label_values(level)
```

**Combined query:**
```logql
{app="$app", environment="$environment", level="$level"}
```

---

## Alerting

### Create an Alert

1. **Edit panel**
2. **Alert tab**
3. **Create alert**

### Example: High Error Rate Alert

**Query:**
```logql
(sum(rate({app="api"} | json | level="error" [5m]))
 / sum(rate({app="api"} [5m]))) * 100
```

**Condition:**
- WHEN `query(A, 5m, now)` IS ABOVE `5`

**For:** 5 minutes

**Annotations:**
- Summary: `High error rate detected: {{ $value }}%`
- Description: `Check logs immediately`

---

### Alert Channels

Configure notifications in:
**Alerting** → **Notification channels**

**Options:**
- Email
- Slack
- PagerDuty
- Webhook
- Microsoft Teams

---

## Pro Tips

### 💡 Tip 1: Use Transformations
Transform query results for better visualization.

**Example:** Convert labels to fields
1. **Transform** tab
2. **Add transformation** → Labels to fields

---

### 💡 Tip 2: Share Dashboards
Export dashboard JSON:
1. **Share** icon (top right)
2. **Export** → **Save to file**

Import on another Grafana:
1. **➕** → **Import**
2. **Upload JSON file**

---

### 💡 Tip 3: Use Dashboard Links
Link related dashboards:
1. **Dashboard settings** → **Links**
2. Add links to other dashboards

---

### 💡 Tip 4: Time Range Sync
Enable time sync across panels:
1. **Dashboard settings** → **Time options**
2. **Link dashboard time**

---

## Best Practices

### ✅ Dashboard Design

1. **Group related panels** into rows
2. **Use meaningful titles** and descriptions
3. **Add units** to metrics (%, ms, etc.)
4. **Set appropriate refresh rates** (5s, 1m, 5m)
5. **Use consistent colors** for statuses

### ✅ Query Optimization

1. **Use variables** to reduce duplication
2. **Cache results** when possible
3. **Limit time ranges** for heavy queries
4. **Use aggregations** over raw logs

---

## Example Dashboards

We've created ready-to-use dashboards in the `dashboard-examples/` folder:

1. **application-overview.json** - Basic app monitoring
2. **performance-monitoring.json** - Latency and throughput
3. **error-tracking.json** - Error analysis
4. **user-activity.json** - User behavior tracking

**Import them:**
```bash
# In Grafana UI:
# + Icon → Import → Upload JSON file
```

---

**Next**: [Production Deployment →](../05-production/kubernetes-deployment.md)
