# Incident Runbook: Network Change Rollback

**Severity**: High
**MTTR Target**: 5 minutes
**Owner**: DevOps Network Team

---

## When to Use This Runbook

- Recent network configuration change caused degradation
- Connectivity issues after deployment
- Unexpected behavior after configuration update
- Failed validation checks
- Emergency rollback required

---

## Prerequisites

- Access to Git repository
- Ansible installed and configured
- SSH access to management host
- Backup configurations exist in `network/cisco_ios/rendered/.backup/`

---

## Rollback Procedure

### Step 1: Identify Problem Configuration (0-2 minutes)

```bash
# Check last deployment
cat artifacts/deploy_report.json

# View recent commits
git log --oneline -5

# Identify problematic change
git show HEAD

# Check current metrics
curl http://localhost:5000/metrics/summary | jq
```

### Step 2: Execute Automated Rollback (2-4 minutes)

```bash
# Run rollback playbook
ansible-playbook ansible/rollback.yml -i ansible/inventory/dev.yml

# Monitor execution
# Playbook will:
# 1. Find backup configs
# 2. Restore from .backup/ directory
# 3. Deploy restored configs (mock mode)
# 4. Run validation
# 5. Generate rollback report
```

### Step 3: Verify Rollback (4-5 minutes)

```bash
# Check rollback report
cat artifacts/rollback_report.json

# Verify configurations restored
ls -lh network/cisco_ios/rendered/

# Compare with backup
diff network/cisco_ios/rendered/.backup/EDGE_ROUTER_01-baseline.cfg \
     network/cisco_ios/rendered/EDGE_ROUTER_01-baseline.cfg

# Check metrics improving
watch -n 3 'curl -s http://localhost:5000/metrics/summary | jq ".p95"'
```

---

## Alternative Rollback Methods

### Method A: Git-Based Rollback

```bash
# Find last known good commit
git log --oneline --graph -10

# Revert to specific commit
git revert <commit-hash>

# Or reset to previous commit (use with caution)
git reset --hard HEAD~1

# Redeploy
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml
```

### Method B: Manual Configuration Restore

```bash
# List available backups
ls -lh network/cisco_ios/rendered/.backup/

# Manually copy specific config
cp network/cisco_ios/rendered/.backup/EDGE_ROUTER_01-qos.cfg \
   network/cisco_ios/rendered/EDGE_ROUTER_01-qos.cfg

# Deploy specific device config (mock mode)
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml \
  --tags network_deploy_mock
```

### Method C: Emergency Manual Rollback (Real Devices)

```bash
# Connect to device
ssh admin@10.100.1.10

# View archive
EDGE_ROUTER_01# show archive

# Rollback to previous config
EDGE_ROUTER_01# configure replace flash:backup-config-<timestamp> force

# Verify
EDGE_ROUTER_01# show running-config | include policy-map
EDGE_ROUTER_01# show ip route
```

---

## Validation Checklist

After rollback, verify:

- [ ] Configurations restored from backup
- [ ] Validation checks pass
- [ ] No security violations (Telnet, etc.)
- [ ] P95 latency below 200ms threshold
- [ ] No packet loss
- [ ] All interfaces operational
- [ ] Routing tables correct
- [ ] QoS policies applied
- [ ] Monitoring functioning

---

## Troubleshooting

### Issue: No backup files found

```bash
# Check backup directory exists
ls -la network/cisco_ios/rendered/.backup/

# If empty, restore from Git history
git checkout HEAD~1 -- network/cisco_ios/rendered/

# Then run rollback
ansible-playbook ansible/rollback.yml -i ansible/inventory/dev.yml
```

### Issue: Rollback playbook fails

```bash
# Run with verbose output
ansible-playbook ansible/rollback.yml -i ansible/inventory/dev.yml -vvv

# Check for permission issues
ls -la network/cisco_ios/rendered/

# Verify inventory file
cat ansible/inventory/dev.yml
```

### Issue: Metrics still degraded after rollback

```bash
# Check if rollback actually deployed
cat artifacts/rollback_report.json

# Verify configuration on device (real mode)
# Or check rendered configs match backup
diff -r network/cisco_ios/rendered/ network/cisco_ios/rendered/.backup/

# May need to investigate deeper issue
# Use LATENCY_SPIKE.md runbook
```

---

## Post-Rollback Actions

### 1. Document Incident
```bash
# Create incident record
# Use RCA_TEMPLATE.md

# Capture state
cp artifacts/deploy_report.json artifacts/incident-$(date +%Y%m%d-%H%M%S)-deploy.json
cp artifacts/rollback_report.json artifacts/incident-$(date +%Y%m%d-%H%M%S)-rollback.json
```

### 2. Notify Stakeholders
- Update incident channel (#incidents)
- Send email to network-team@bank.example.com
- Update change management system
- Close PagerDuty incident

### 3. Root Cause Analysis
- Review what change caused issue
- Identify why validation didn't catch it
- Update validation checks if needed
- Document lessons learned

---

## Prevention Measures

### Before Next Deployment

1. **Enhanced Testing**
   ```bash
   # Run validation before deploy
   ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml --check

   # Review changes carefully
   git diff HEAD~1 network/
   ```

2. **Staged Rollout**
   - Deploy to single device first
   - Monitor for 30 minutes
   - Then deploy to remaining devices

3. **Automated Validation**
   - Ensure all validation checks pass
   - Add additional checks if needed
   - Review validation_report.json

---

## Rollback SLA

| Environment | Target | Maximum |
|-------------|--------|---------|
| Production | 3 min | 5 min |
| Staging | 5 min | 10 min |
| Development | 10 min | 15 min |

---

## Escalation

If rollback fails or doesn't resolve issue:

1. **Immediate** (0 min): Senior Network Engineer
2. **T+5 min**: Network Architecture Team
3. **T+10 min**: Director of Engineering
4. **T+15 min**: Vendor TAC support (Cisco)

---

## Related Runbooks

- [LATENCY_SPIKE.md](LATENCY_SPIKE.md) - Latency issue resolution
- [CREDENTIAL_COMPROMISE.md](CREDENTIAL_COMPROMISE.md) - Security incident
- [RCA_TEMPLATE.md](RCA_TEMPLATE.md) - Post-incident review

---

## Rollback Decision Tree

```
Network Issue Detected
        |
        v
Recent Change? ─── No ──> Use LATENCY_SPIKE.md
        |
       Yes
        |
        v
Backup Exists? ─── No ──> Use Git rollback
        |
       Yes
        |
        v
Run ansible rollback.yml
        |
        v
Metrics OK? ─── Yes ──> Document & Close
        |
        No
        |
        v
Try Git rollback
        |
        v
Metrics OK? ─── Yes ──> Document & Close
        |
        No
        |
        v
Manual intervention + Escalate
```

---

**Last Updated**: 2026-01-17
**Version**: 1.0
**Reviewers**: Network Team, DevOps Team
