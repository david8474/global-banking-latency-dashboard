# Service Catalog: Latency Probe Deployment

**Service ID**: MON-LAT-001
**Category**: Monitoring & Observability
**Owner**: DevOps Observability Team
**SLA**: 4 business hours

---

## Description

Deploy synthetic latency monitoring probes that continuously measure application response times across regions and endpoints. Provides real-time SLA monitoring and automated alerting.

---

## Use Cases

- Monitor critical application endpoints (APIs, web apps)
- Measure cross-region latency
- SLA compliance monitoring
- Performance regression detection
- Capacity planning data collection

---

## Inputs

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `probe_name` | string | Yes | - | Unique probe identifier |
| `target_endpoints` | list | Yes | - | URLs or IPs to monitor |
| `source_regions` | list | Yes | - | Regions to probe from |
| `probe_frequency` | string | No | 60s | How often to probe (30s, 60s, 300s) |
| `alert_threshold_p95` | number | No | 200 | P95 latency threshold in ms |
| `alert_threshold_p99` | number | No | 400 | P99 latency threshold in ms |
| `protocol` | enum | No | https | http, https, icmp, tcp |
| `timeout` | number | No | 5000 | Request timeout in ms |
| `tags` | map | No | {} | Probe metadata tags |

### Example Input

```yaml
probe_name: bank-app-api-latency
target_endpoints:
  - https://api.bank.example.com/health
  - https://api.bank.example.com/v1/accounts
  - https://api.bank.example.com/v1/transactions
source_regions:
  - us-east-1
  - us-west-2
  - eu-west-1
  - ap-southeast-1
probe_frequency: 60s
alert_threshold_p95: 200
alert_threshold_p99: 400
protocol: https
timeout: 5000
tags:
  application: core-banking
  criticality: high
  team: platform-team
```

---

## Outputs

| Output | Type | Description |
|--------|------|-------------|
| `probe_id` | string | Unique probe identifier |
| `dashboard_url` | string | CloudWatch/Grafana dashboard URL |
| `metric_namespace` | string | CloudWatch metric namespace |
| `alarm_arns` | list | CloudWatch alarm ARNs |
| `data_stream` | string | Kinesis/S3 path for raw data |

### Example Output

```json
{
  "probe_id": "probe-bank-app-api-latency-a1b2c3",
  "dashboard_url": "https://console.aws.amazon.com/cloudwatch/dashboards/BankAppAPI",
  "metric_namespace": "BankPlatform/Latency",
  "alarm_arns": [
    "arn:aws:cloudwatch:us-east-1:123456:alarm:bank-app-api-p95",
    "arn:aws:cloudwatch:us-east-1:123456:alarm:bank-app-api-p99"
  ],
  "data_stream": "s3://bank-platform-metrics/latency/bank-app-api/"
}
```

---

## Deployment Process

### 1. Request Submission

```bash
# Create probe configuration
cat > latency-probe-request.yaml <<EOF
service: latency_probe
inputs:
  probe_name: my-app-latency
  target_endpoints:
    - https://my-app.bank.example.com/health
  source_regions:
    - us-east-1
  probe_frequency: 60s
  alert_threshold_p95: 200
  protocol: https
EOF

# Submit via Git
git checkout -b latency-probe-my-app
cp latency-probe-request.yaml catalog/requests/
git add catalog/requests/latency-probe-request.yaml
git commit -m "Request: Latency probe for my-app"
git push origin latency-probe-my-app
```

### 2. Auto-Approval Process

**Approval Required**: No (auto-approved for standard configurations)

**Auto-approval Criteria**:
- Standard probe frequency (30s, 60s, 300s)
- Targets internal endpoints only
- Standard protocol (http/https)
- Reasonable timeout (<10s)

**Manual Approval Required For**:
- High-frequency probes (<30s)
- External/third-party endpoints
- Custom protocols
- Aggressive timeouts

### 3. Automated Deployment

```bash
# Deploy via Ansible
ansible-playbook ansible/deploy-latency-probe.yml \
  -i ansible/inventory/prod.yml \
  -e "@catalog/requests/latency-probe-request.yaml"

# Verify deployment
curl http://localhost:5000/probes/my-app-latency
```

### 4. Integration with Airflow

The probe is automatically added to the `latency_pipeline` DAG:

```python
# Auto-generated DAG task
probe_my_app = PythonOperator(
    task_id='probe_my_app_latency',
    python_callable=check_latency,
    op_kwargs={
        'probe_name': 'my-app-latency',
        'endpoints': ['https://my-app.bank.example.com/health'],
        'threshold_p95': 200,
    }
)
```

### 5. Dashboard Creation

Automated dashboard includes:
- P50, P95, P99 latency trends
- Error rate
- Availability percentage
- Regional breakdown
- Threshold violation alerts

Access: `http://localhost:8080/dashboards/my-app-latency`

---

## Guardrails

### Resource Limits

- Maximum 100 probes per account
- Maximum 50 endpoints per probe
- Maximum 10 source regions per probe
- Minimum probe frequency: 30 seconds
- Maximum timeout: 30 seconds

### Cost Controls

| Probe Frequency | Requests/Month | Cost Estimate |
|----------------|----------------|---------------|
| 30s | 2.6M | $15-25 |
| 60s | 1.3M | $8-15 |
| 300s (5min) | 260K | $2-5 |

### Security Controls

- Probes run with least-privilege IAM role
- No sensitive data in probe requests
- Encrypted in transit (TLS 1.2+)
- Audit logging enabled
- Network ACLs restrict probe sources

---

## Monitoring Data

### Metrics Collected

| Metric | Unit | Description |
|--------|------|-------------|
| `latency_ms` | milliseconds | Request latency |
| `dns_time` | milliseconds | DNS resolution time |
| `connect_time` | milliseconds | TCP connection time |
| `ssl_time` | milliseconds | SSL handshake time |
| `ttfb` | milliseconds | Time to first byte |
| `status_code` | number | HTTP status code |
| `success` | boolean | Request success/failure |

### Percentiles

Automatically computed:
- P50 (median)
- P90
- P95
- P99
- P99.9
- Max

### Aggregations

- Per endpoint
- Per region
- Per time window (1min, 5min, 1hour, 1day)

---

## Alerting

### Default Alerts

| Alert | Condition | Severity | Action |
|-------|-----------|----------|--------|
| High P95 Latency | P95 > threshold for 2 periods | High | Create change request |
| High P99 Latency | P99 > 2x threshold | Medium | Log warning |
| Availability | Success rate < 99% | Critical | Page on-call |
| Probe Failure | Probe not running | High | Auto-restart |

### Custom Alerts

```yaml
custom_alerts:
  - name: regional-latency-spike
    condition: |
      p95(region=us-east-1) > 200ms AND
      p95(region=us-west-2) < 100ms
    action: investigate_us_east_1_routing
```

---

## Data Retention

| Data Type | Retention | Storage |
|-----------|-----------|---------|
| Raw metrics | 30 days | S3 Standard |
| Aggregated (1min) | 90 days | S3 Infrequent Access |
| Aggregated (1hour) | 1 year | S3 Glacier |
| Aggregated (1day) | 3 years | S3 Deep Archive |

---

## Troubleshooting

### Common Issues

**Issue**: Probe shows high latency
```bash
# Check from probe source directly
curl -w "@curl-format.txt" -o /dev/null -s https://my-app.bank.example.com/health

# Check network path
traceroute my-app.bank.example.com

# Review recent changes
cat artifacts/deploy_report.json
```

**Issue**: Probe not collecting metrics
```bash
# Check probe status
docker-compose logs latency-agent

# Verify Airflow DAG
curl http://localhost:8080/api/v1/dags/latency_pipeline/dagRuns

# Check metrics API
curl http://localhost:5000/metrics/latency
```

**Issue**: False positive alerts
```bash
# Adjust thresholds
ansible-playbook ansible/update-probe-threshold.yml \
  -e "probe_name=my-app-latency" \
  -e "new_threshold_p95=300"

# Or suppress specific alerts temporarily
# (requires manual approval for >24 hours)
```

---

## Best Practices

### Probe Configuration

1. **Start Conservative**: Begin with 60s frequency
2. **Set Realistic Thresholds**: Based on baseline + buffer
3. **Monitor Costs**: Review monthly spend
4. **Tag Properly**: For cost allocation and filtering

### Endpoint Selection

1. **Use Health Endpoints**: Lightweight, fast responses
2. **Avoid Heavy Operations**: No writes, no complex queries
3. **Include Critical Paths**: Most important user journeys
4. **Diverse Regions**: Cover all user populations

### Alert Configuration

1. **Avoid Alert Fatigue**: Don't over-alert
2. **Actionable Alerts**: Each alert should have clear response
3. **Right Severity**: Critical for user-impacting issues only
4. **Escalation Path**: Define clear ownership

---

## Decommissioning

When probe is no longer needed:

```bash
# Remove probe configuration
ansible-playbook ansible/remove-probe.yml \
  -e "probe_name=my-app-latency"

# Archive historical data
aws s3 sync s3://bank-platform-metrics/latency/my-app-latency/ \
            s3://bank-platform-archive/latency/my-app-latency/

# Update documentation
# Remove from monitoring dashboard
```

---

## SLA

| Metric | Target |
|--------|--------|
| Probe Availability | 99.9% |
| Data Freshness | <2 minutes |
| Alert Delivery | <1 minute |
| Dashboard Load Time | <3 seconds |

---

## Pricing

| Component | Cost |
|-----------|------|
| Probe execution | $0.20 per 1M requests |
| CloudWatch metrics | $0.30 per metric |
| CloudWatch alarms | $0.10 per alarm |
| S3 storage | $0.023 per GB |
| Data transfer | $0.09 per GB |

**Typical Cost**: $10-50/month per probe depending on frequency and retention

---

## Related Services

- [NETWORK_SEGMENT.md](NETWORK_SEGMENT.md) - Network provisioning
- [QOS_ROLLOUT.md](QOS_ROLLOUT.md) - Traffic optimization

---

## Contact

- **Service Owner**: observability-team@bank.example.com
- **Support Channel**: #observability-platform
- **Documentation**: https://wiki.bank.example.com/monitoring/latency-probes

---

**Version**: 1.0
**Last Updated**: 2026-01-17
**Next Review**: 2026-04-17
