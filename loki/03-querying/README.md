# 🔍 LogQL Query Guide

Master Loki's query language with practical examples you'll use every day.

## 📚 Learning Path

### **Start Here** → [Basic Queries](basic-queries.md)
Learn the fundamentals of LogQL:
- Stream selectors
- Filters and parsers
- Label extraction
- Common patterns

**Time:** 15-20 minutes  
**Best for:** Beginners, first-time users

---

### **Level Up** → [Advanced Queries](advanced-queries.md) 
Master metrics and aggregations:
- Rate calculations
- Statistical functions
- Complex aggregations
- Query optimization

**Time:** 30-40 minutes  
**Best for:** Production use, monitoring dashboards

---

### **Real World** → [DevOps Scenarios](real-world-scenarios.md)
Production debugging patterns:
- Incident response
- Performance troubleshooting
- Security monitoring
- SLI/SLO tracking
- Cost optimization
- Deployment validation

**Time:** 45 minutes  
**Best for:** DevOps engineers, SREs, on-call engineers

---

### **⭐ Production Experience** → [War Stories](production-war-stories.md) 🔥 **NEW**
Actual production incidents with complete investigations:
- **Incident #1:** Database timeout storm (midnight outage)
- **Incident #2:** Silent data corruption (pricing bug)
- **Incident #3:** The DDoS that wasn't (auto-scaler loop)
- **Incident #4:** Credential leak (security breach)

Each includes:
- Complete timeline
- Step-by-step queries
- Root cause analysis
- Resolution and learnings

**Time:** 1 hour  
**Best for:** Learning from real production incidents, interview prep, on-call training

---

## 🎯 Quick Reference

### Most Used Queries

#### Find Errors
```logql
{app="api"} | json | level="error"
```

#### Error Rate %
```logql
(sum(rate({app="api"} |= "error" [5m])) / sum(rate({app="api"} [5m]))) * 100
```

#### P95 Latency
```logql
quantile_over_time(0.95, {app="api"} | json | unwrap response_time [5m])
```

#### Top Errors
```logql
topk(10, sum by (error_type) (count_over_time({app="api"} | json | level="error" [1h])))
```

---

## 💡 Pro Tips

1. **Always use label selectors** - Never query `{}` alone
2. **Filter early** - Apply filters before parsing
3. **Use short time ranges** - Start with 5-15 minutes
4. **Test incrementally** - Build complex queries step by step

---

## 🚀 Next Steps

- Try the [hands-on examples](basic-queries.md)
- Practice [real debugging scenarios](real-world-scenarios.md)
- Learn from [production incidents](production-war-stories.md)
- Build your first [Grafana dashboard](../04-grafana-integration/setup.md)
