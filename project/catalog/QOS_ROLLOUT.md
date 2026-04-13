# Service Catalog: QoS Policy Rollout

**Service ID**: NET-QOS-001
**Category**: Network Optimization
**Owner**: Network Engineering Team
**SLA**: 1 business day

---

## Description

Deploy or update Quality of Service (QoS) policies on network devices to prioritize critical banking traffic. Ensures voice, video, and critical data applications receive appropriate bandwidth and priority treatment.

---

## Use Cases

- New application requiring traffic prioritization
- Latency reduction for time-sensitive applications
- Bandwidth optimization during peak hours
- Regulatory compliance (e.g., VoIP 911 requirements)
- Performance troubleshooting and remediation

---

## Inputs

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `policy_name` | string | Yes | - | Unique QoS policy name |
| `target_devices` | list | Yes | - | Network devices to apply policy |
| `traffic_classes` | list | Yes | - | Traffic classification and prioritization |
| `interfaces` | list | No | all | Specific interfaces (default: all WAN) |
| `scheduling_algorithm` | enum | No | cbwfq | cbwfq, priority-queue, weighted-fair |
| `enable_wred` | boolean | No | true | Enable Weighted Random Early Detection |
| `rollout_strategy` | enum | No | staged | staged, immediate, canary |

### Traffic Classes Structure

```yaml
traffic_classes:
  - name: VOICE
    priority: high
    bandwidth_percent: 30
    dscp: ef
    description: VoIP and UC traffic
  - name: VIDEO
    priority: medium
    bandwidth_percent: 25
    dscp: af41
    description: Video conferencing
  - name: CRITICAL_DATA
    priority: medium
    bandwidth_percent: 25
    dscp: af31
    description: Transaction processing
  - name: BEST_EFFORT
    priority: low
    bandwidth_percent: 20
    dscp: default
    description: General traffic
```

### Example Input

```yaml
policy_name: BANK_QOS_POLICY_V2
target_devices:
  - EDGE_ROUTER_01
  - EDGE_ROUTER_02
  - CORE_SWITCH_01
traffic_classes:
  - name: VOICE
    priority: high
    bandwidth_percent: 30
    dscp: ef
  - name: VIDEO
    priority: medium
    bandwidth_percent: 25
    dscp: af41
  - name: CRITICAL_DATA
    priority: medium
    bandwidth_percent: 25
    dscp: af31
  - name: BEST_EFFORT
    priority: low
    bandwidth_percent: 20
    dscp: default
interfaces:
  - GigabitEthernet0/0/0
  - GigabitEthernet0/0/1
scheduling_algorithm: cbwfq
enable_wred: true
rollout_strategy: staged
```

---

## Outputs

| Output | Type | Description |
|--------|------|-------------|
| `policy_id` | string | Unique policy deployment ID |
| `devices_configured` | list | Successfully configured devices |
| `configuration_files` | list | Generated config file paths |
| `validation_report` | object | Policy validation results |
| `performance_baseline` | object | Pre-deployment latency metrics |

### Example Output

```json
{
  "policy_id": "qos-deploy-20260117-103045",
  "devices_configured": [
    "EDGE_ROUTER_01",
    "EDGE_ROUTER_02"
  ],
  "configuration_files": [
    "network/cisco_ios/rendered/EDGE_ROUTER_01-qos.cfg",
    "network/cisco_ios/rendered/EDGE_ROUTER_02-qos.cfg"
  ],
  "validation_report": {
    "syntax_valid": true,
    "compliance_check": "passed",
    "bandwidth_total": 100,
    "priority_queue_configured": true
  },
  "performance_baseline": {
    "p95_before": 220,
    "p99_before": 450,
    "timestamp": "2026-01-17T10:25:00Z"
  }
}
```

---

## Deployment Process

### 1. Request & Planning

```bash
# Create QoS policy request
cat > qos-policy-request.yaml <<EOF
service: qos_rollout
inputs:
  policy_name: ENHANCED_QOS_V2
  target_devices:
    - EDGE_ROUTER_01
    - EDGE_ROUTER_02
  traffic_classes:
    - name: VOICE
      priority: high
      bandwidth_percent: 30
      dscp: ef
    - name: CRITICAL_DATA
      priority: medium
      bandwidth_percent: 40
      dscp: af31
    - name: BEST_EFFORT
      priority: low
      bandwidth_percent: 30
      dscp: default
  rollout_strategy: staged
EOF

# Submit for review
git checkout -b qos-policy-enhanced-v2
cp qos-policy-request.yaml catalog/requests/
git add catalog/requests/qos-policy-request.yaml
git commit -m "Request: Enhanced QoS policy v2"
git push origin qos-policy-enhanced-v2
```

### 2. Review & Approval

**Approval Matrix**:
- **Requestor**: Application/Network team
- **Technical Review**: Network Engineer (mandatory)
- **Performance Review**: Network Architect (mandatory)
- **Final Approval**: Change Advisory Board (CAB)

**Review Checklist**:
- [ ] Traffic classes add up to 100% bandwidth
- [ ] Priority queue usage < 33% (Cisco best practice)
- [ ] DSCP values follow RFC standards
- [ ] No conflicts with existing policies
- [ ] Rollout strategy appropriate for risk level
- [ ] Rollback plan documented
- [ ] Change window scheduled

### 3. Pre-deployment Validation

```bash
# Update Ansible inventory with new QoS policy
vim ansible/inventory/prod.yml
# Add/update qos_policy section

# Render configurations locally
ansible-playbook ansible/deploy.yml -i ansible/inventory/prod.yml --check

# Review rendered configs
cat network/cisco_ios/rendered/EDGE_ROUTER_01-qos.cfg

# Validate syntax and compliance
ansible-playbook ansible/validate.yml -i ansible/inventory/prod.yml
```

### 4. Staged Rollout

#### Stage 1: Single Device (Canary)
```bash
# Deploy to first device only
ansible-playbook ansible/deploy.yml -i ansible/inventory/prod.yml \
  -e "target_devices=['EDGE_ROUTER_01']" \
  -e "deploy_mode=real"

# Monitor for 30 minutes
watch -n 30 'curl -s http://localhost:5000/metrics/summary | jq ".p95"'

# Check device metrics
ssh admin@10.100.1.10
EDGE_ROUTER_01# show policy-map interface GigabitEthernet0/0/0
EDGE_ROUTER_01# show queueing interface GigabitEthernet0/0/0
```

#### Stage 2: Validation
```bash
# Verify latency improvements
curl http://localhost:5000/metrics/summary | jq

# Check for packet drops
ssh admin@10.100.1.10
EDGE_ROUTER_01# show interface GigabitEthernet0/0/0 | include drops

# Review change request status
cat artifacts/change_request.json
```

#### Stage 3: Full Rollout
```bash
# If Stage 1 successful, deploy to remaining devices
ansible-playbook ansible/deploy.yml -i ansible/inventory/prod.yml \
  -e "deploy_mode=real"

# Monitor all devices
ansible-playbook ansible/monitor-qos.yml -i ansible/inventory/prod.yml
```

### 5. Post-deployment Verification

```bash
# Collect performance metrics
curl http://localhost:5000/metrics/summary > post-deployment-metrics.json

# Compare before/after
jq -s '.[0].p95, .[1].p95' pre-deployment-metrics.json post-deployment-metrics.json

# Verify QoS policy active on all devices
ansible-playbook ansible/verify-qos.yml -i ansible/inventory/prod.yml

# Generate deployment report
cat artifacts/deploy_report.json
```

---

## Guardrails

### Configuration Validation

- Total bandwidth allocation must equal 100%
- Priority queue ≤ 33% of total bandwidth
- DSCP values must be standard (RFC 2474)
- No overlapping traffic classifications
- Minimum 5% bandwidth for class-default

### Performance Guardrails

- Monitor latency for 30 min after first device
- Rollback if P95 increases by >20%
- Check for drops/discards on interfaces
- Verify no new errors in logs

### Compliance Requirements

- All QoS changes require CAB approval
- Configuration backup before deployment
- Change window: Off-peak hours only
- Rollback plan documented and tested
- Post-implementation review within 48 hours

---

## Traffic Classification Guide

### DSCP Values (RFC 2474)

| Class | DSCP | Decimal | Binary | Use Case |
|-------|------|---------|--------|----------|
| EF (Expedited Forwarding) | ef | 46 | 101110 | Voice, real-time |
| AF41 (Assured Forwarding) | af41 | 34 | 100010 | Video, interactive |
| AF31 | af31 | 26 | 011010 | Critical data |
| AF21 | af21 | 18 | 010010 | Standard data |
| Default | default | 0 | 000000 | Best effort |

### Bandwidth Allocation Guidelines

| Application Type | Recommended % | Priority |
|------------------|---------------|----------|
| VoIP / UC | 20-30% | High (LLQ) |
| Video Conference | 15-25% | Medium |
| Transaction Systems | 20-30% | Medium |
| Standard Apps | 15-25% | Low |
| Best Effort | 10-20% | Low |

---

## Monitoring

### Key Metrics

| Metric | Normal | Warning | Critical |
|--------|--------|---------|----------|
| P95 Latency | <150ms | 150-200ms | >200ms |
| Packet Loss | <0.01% | 0.01-0.1% | >0.1% |
| Jitter (Voice) | <30ms | 30-50ms | >50ms |
| Queue Drops | <0.1% | 0.1-1% | >1% |

### Device Commands

```bash
# Check policy-map configuration
show policy-map BANK_QOS_POLICY

# Check policy application
show policy-map interface GigabitEthernet0/0/0

# View class statistics
show class-map

# Check queue statistics
show queueing interface GigabitEthernet0/0/0

# Monitor in real-time
show policy-map interface GigabitEthernet0/0/0 | include drops
```

---

## Rollback Procedure

### Automatic Rollback Triggers

- P95 latency increase >20%
- Packet loss >0.5%
- Interface errors increase >10x
- Critical application alerts

### Manual Rollback

```bash
# Execute rollback playbook
ansible-playbook ansible/rollback.yml -i ansible/inventory/prod.yml

# Verify rollback successful
ansible-playbook ansible/verify-qos.yml -i ansible/inventory/prod.yml

# Confirm metrics returned to baseline
curl http://localhost:5000/metrics/summary | jq ".p95"
```

### Emergency Rollback (Device CLI)

```bash
# Connect to device
ssh admin@10.100.1.10

# Remove policy from interface
EDGE_ROUTER_01# configure terminal
EDGE_ROUTER_01(config)# interface GigabitEthernet0/0/0
EDGE_ROUTER_01(config-if)# no service-policy output BANK_QOS_POLICY_V2
EDGE_ROUTER_01(config-if)# service-policy output BANK_QOS_POLICY_V1
EDGE_ROUTER_01(config-if)# end

# Verify
EDGE_ROUTER_01# show policy-map interface GigabitEthernet0/0/0
```

---

## Troubleshooting

### Issue: High packet drops in priority queue

```bash
# Check if priority queue oversized
show policy-map interface GigabitEthernet0/0/0

# Solution: Reduce priority queue bandwidth
# Or check for traffic misclassification
show class-map VOICE
```

### Issue: Latency not improving

```bash
# Verify policy actually applied
show run interface GigabitEthernet0/0/0 | include service-policy

# Check if traffic classified correctly
show policy-map interface GigabitEthernet0/0/0

# Verify DSCP marking at source
# May need to mark traffic earlier in path
```

### Issue: Some classes not getting bandwidth

```bash
# Check for queuing algorithm issues
show queueing interface GigabitEthernet0/0/0

# Verify WRED configuration if enabled
show random-detect

# Adjust bandwidth percentages if needed
```

---

## Best Practices

1. **Start Conservative**: Begin with modest differentiation
2. **Monitor Continuously**: Track metrics for 48 hours post-deployment
3. **Document Everything**: Traffic flows, DSCP mappings, decisions
4. **Test in Staging**: Always test on non-production first
5. **Staged Rollout**: Never deploy to all devices simultaneously
6. **Keep It Simple**: Fewer classes = easier to manage
7. **Regular Review**: Quarterly review of QoS effectiveness

---

## SLA

| Metric | Target |
|--------|--------|
| Deployment Time | <4 hours (staged rollout) |
| Rollback Time | <15 minutes |
| Latency Improvement | ≥30% reduction in P95 |
| Success Rate | ≥98% of deployments |

---

## Pricing

| Component | Cost |
|-----------|------|
| Engineering Time | $500-2000 per policy |
| Testing/Validation | $200-500 |
| Change Window | $0 (off-peak) |
| Monitoring (30 days) | Included |

**Total**: $700-2500 per policy deployment

---

## Related Services

- [NETWORK_SEGMENT.md](NETWORK_SEGMENT.md) - Network provisioning
- [LATENCY_PROBES.md](LATENCY_PROBES.md) - Performance monitoring

---

## Contact

- **Service Owner**: network-qos-team@bank.example.com
- **Support Channel**: #network-performance
- **Emergency**: network-oncall@ (PagerDuty)

---

**Version**: 1.0
**Last Updated**: 2026-01-17
**Next Review**: 2026-04-17
