# 🔍 LogQL Basics: Querying Your Logs

LogQL is Loki's query language—think of it as grep meets SQL for logs. This guide will teach you to write powerful queries in minutes!

## Query Structure

Every LogQL query has two parts:

```
{label selectors} | filter expressions | parser | more filters
└─────┬─────────┘   └──────────┬──────────────────────────┘
   Stream             Log pipeline
   Selector           (optional)
```

### 1. **Stream Selector** (Required)
Pick which log streams to search using labels:
```logql
{app="api", environment="production"}
```

### 2. **Log Pipeline** (Optional)
Filter, parse, and transform the logs:
```logql
|= "error" | json | level="critical"
```

---

## Basic Queries

### Query 1: Get All Logs from an App
```logql
{app="sample-app"}
```
**What it does**: Shows all logs from containers labeled `app="sample-app"`

**When to use**: Initial exploration, testing setup

---

### Query 2: Filter for Specific Text
```logql
{app="sample-app"} |= "error"
```
**What it does**: Shows only logs containing the word "error"

**Operators:**
- `|=` contains (case-sensitive)
- `!=` doesn't contain
- `|~ "regex"` matches regex
- `!~ "regex"` doesn't match regex

**Examples:**
```logql
# Find database errors
{app="api"} |= "database" |= "timeout"

# Exclude health checks
{app="api"} != "healthcheck"

# Match email pattern
{app="api"} |~ "user@[a-z]+\\.com"
```

---

### Query 3: Parse JSON Logs
```logql
{app="sample-app"} | json
```
**What it does**: Parses JSON log lines into structured fields

**Example log:**
```json
{"level":"error", "userId":"123", "message":"payment failed"}
```

**After parsing**, you can access fields:
```logql
{app="sample-app"} | json | level="error"
```

**Extract specific fields:**
```logql
{app="sample-app"} | json | line_format "User {{.userId}}: {{.message}}"
```

---

### Query 4: Multiple Label Filters
```logql
{app="sample-app", level="error", environment="prod"}
```
**What it does**: AND condition—must match ALL labels

**OR condition** (use regex):
```logql
{app=~"api|web|worker"}
```
Matches any app matching the pattern.

---

### Query 5: Time Range Selection

**Last 5 minutes:**
```logql
{app="sample-app"} [5m]
```

**Specific time range:**
Use Grafana's time picker or:
```logql
{app="sample-app"} [2023-12-11T10:00:00Z:2023-12-11T11:00:00Z]
```

---

## Parsing & Formatting

### Parse JSON
```logql
{app="sample-app"} | json
```

### Parse Logfmt
For logs like: `level=info user=john action=login`
```logql
{app="api"} | logfmt
```

### Extract with Regex
```logql
{app="api"} | regexp "user=(?P<user>\\w+)"
```
Extracts username into a `user` label.

### Format Output
```logql
{app="sample-app"} | json | line_format "{{.level}}: {{.message}}"
```
**Output:**
```
error: payment failed
info: user logged in
```

---

## Filtering After Parsing

Once parsed, filter on extracted fields:

```logql
{app="sample-app"} 
  | json 
  | level="error" 
  | userId="123"
```

**Numeric comparisons:**
```logql
{app="sample-app"} | json | duration > 500
```
Shows logs where duration exceeds 500ms.

---

## Hands-On Practice

Try these queries in Grafana Explore:

### 1. Find All Errors
```logql
{app="sample-app"} | json | level="error"
```

### 2. Find Slow Requests
```logql
{app="sample-app"} | json | duration > 300
```

### 3. Track Specific User
```logql
{app="sample-app"} | json | userId="user_42"
```

### 4. Count Error Types
```logql
{app="sample-app"} 
  | json 
  | level="error" 
  | line_format "{{.message}}"
```

### 5. Find Checkout Errors
```logql
{app="sample-app"} 
  | json 
  | action="checkout" 
  | level="error"
```

---

## Common Patterns

### Pattern 1: Error Investigation
```logql
{container="my-app"} 
  | json 
  | level=~"error|fatal" 
  | line_format "{{.timestamp}} [{{.level}}] {{.message}}"
```

### Pattern 2: User Activity Tracking
```logql
{app="api"} 
  | json 
  | userId="12345"
  | line_format "{{.action}} at {{.timestamp}}"
```

### Pattern 3: Performance Monitoring
```logql
{app="api"} 
  | json 
  | duration > 1000
  | line_format "Slow request: {{.action}} took {{.duration}}ms"
```

---

## Pro Tips

### ✅ **DO:**
- Use specific label selectors to reduce data scanned
- Parse once, filter multiple times
- Use `line_format` for readable output

### ❌ **DON'T:**
- Query without label selectors: `{}` (scans everything!)
- Use regex when simple string match works
- Query huge time ranges without filters

---

## Query Performance

**Fast Query** ⚡:
```logql
{app="api", environment="prod"} |= "error" [5m]
```
- Specific labels
- Short time range
- Simple filter

**Slow Query** 🐌:
```logql
{} |~ ".*complicated.*regex.*" [7d]
```
- No label selector
- Complex regex
- Long time range

---

**Next**: [Advanced LogQL Queries →](advanced-queries.md)
