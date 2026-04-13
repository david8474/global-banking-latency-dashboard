# Incident Runbook: Latency Spike

**Severity**: High
**MTTR Target**: 15 minutes
**Owner**: DevOps Network Team

---

## Symptoms

- P95 latency exceeds 200ms threshold
- CloudWatch alarm triggered: `bank-latency-platform-latency-p95-dev`
- Airflow DAG `latency_pipeline` creates change request
- Customer reports slow application response

---

## Detection

### Automated
- Airflow DAG detects SLA breach every 2 minutes
- Change request created: `artifacts/change_request.json`
- PagerDuty alert sent to on-call engineer

### Manual
- CloudWatch dashboard shows elevated latency
- Customer complaints via support tickets
- Application monitoring alerts

---

## Immediate Actions (0-5 minutes)

### 1. Acknowledge Alert
```bash
# Acknowledge in PagerDuty
# Update incident channel in Slack: #incidents
```

### 2. Check Current Metrics
```bash
# View latest metrics
curl http://localhost:5000/metrics/summary | jq

# Check Airflow UI
open http://localhost:8080/dags/latency_pipeline/grid

# View change request
cat artifacts/change_request.json
```

### 3. Initial Assessment
```bash
# Check if spike is ongoing
watch -n 5 'curl -s http://localhost:5000/metrics/summary | jq ".p95"'

# Review recent deployments
git log --oneline -10 --graph

# Check for infrastructure changes
cd terraform && terraform show | grep -A 5 "last_modified"
```

---

## Investigation (5-10 minutes)

### 4. Identify Root Cause

#### Network Path Issues
```bash
# Check route status
ansible-playbook -i ansible/inventory/dev.yml -m shell -a "cat network/cisco_ios/rendered/*routing.cfg | grep 'track'"

# Review QoS policy application
cat network/cisco_ios/rendered/*qos.cfg | grep "service-policy"
```

#### Recent Configuration Changes
```bash
# View last deployment
cat artifacts/deploy_report.json | jq ".timestamp, .network"

# Check Git history
git log --since="1 hour ago" --oneline
```

#### Infrastructure Changes
```bash
# Check Terraform state
cd terraform
terraform show | grep -E "(nat_gateway|route_table)"
```

---

## Resolution (10-15 minutes)

### Option A: Apply QoS Optimization (If not already applied)
```bash
# Verify change request
cat artifacts/change_request.json

# Deploy QoS improvements
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml

# Monitor impact
watch -n 5 'curl -s http://localhost:5000/metrics/summary | jq ".p95"'
```

### Option B: Rollback Recent Change
```bash
# If recent deployment caused issue
ansible-playbook ansible/rollback.yml -i ansible/inventory/dev.yml

# Verify rollback
cat artifacts/rollback_report.json

# Confirm metrics improving
watch -n 5 'curl -s http://localhost:5000/metrics/summary | jq ".p95"'
```

### Option C: Traffic Rerouting (Manual)
```bash
# If specific path is degraded, update routing policy
# Edit ansible/inventory/dev.yml
# Modify cisco_devices[].interfaces to prioritize alternate path
# Redeploy

ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml
```

---

## Verification (Post-Resolution)

### 5. Confirm Resolution
```bash
# Check P95 latency is below threshold
curl http://localhost:5000/metrics/summary | jq ".p95"
# Should be < 200ms

# Verify no new change requests
ls -lt artifacts/change_request.json

# Check Airflow DAG runs
# Should show "No SLA breach detected"
```

### 6. Update Incident Status
```bash
# Mark resolved in PagerDuty
# Post resolution in Slack #incidents
# Update incident tracking system
```

---

## Post-Incident Actions

### 7. Documentation
- Complete RCA using [RCA_TEMPLATE.md](RCA_TEMPLATE.md)
- Document timeline in incident tracker
- Update runbook with lessons learned

### 8. Follow-up
- Review metrics for 24 hours
- Schedule post-incident review meeting
- Identify preventive measures

---

## Escalation Path

| Time Elapsed | Action |
|--------------|--------|
| 0 min | On-call DevOps Engineer |
| 15 min | Escalate to Senior Network Engineer |
| 30 min | Engage Network Architecture Team |
| 45 min | Executive notification (CTO/VP Eng) |

---

## Key Metrics

| Metric | Normal | Degraded | Critical |
|--------|--------|----------|----------|
| P95 Latency | <150ms | 150-200ms | >200ms |
| P99 Latency | <300ms | 300-400ms | >400ms |
| Packet Loss | <0.1% | 0.1-1% | >1% |

---

## Related Runbooks

- [NETWORK_ROLLBACK.md](NETWORK_ROLLBACK.md) - Network change rollback procedure
- [CREDENTIAL_COMPROMISE.md](CREDENTIAL_COMPROMISE.md) - Security incident response
- [RCA_TEMPLATE.md](RCA_TEMPLATE.md) - Post-incident analysis template

---

## Contact Information

- **On-call Engineer**: Check PagerDuty rotation
- **Slack Channel**: #devops-network-platform
- **Escalation Email**: network-escalation@bank.example.com

---

**Last Updated**: 2026-01-17
**Version**: 1.0
**Reviewers**: Network Team, DevOps Team
