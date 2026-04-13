# Quick Start Guide

Get the Bank Latency & Stability Platform running locally in under 10 minutes.

---

## Prerequisites

Ensure you have these installed:
- Docker & Docker Compose
- Python 3.9+
- Terraform 1.5+
- Ansible 2.15+
- Git

---

## 5-Minute Demo

### Step 1: Run Preflight Check
```bash
./scripts/preflight.sh
```

This validates all prerequisites are installed.

### Step 2: Start the Platform
```bash
./scripts/local_up.sh
```

Wait 60-90 seconds for all services to start.

### Step 3: Access the UI
```bash
# Open Airflow UI in your browser
open http://localhost:8080

# Login credentials:
# Username: airflow
# Password: airflow
```

### Step 4: Watch the Pipeline
1. Click on the `latency_pipeline` DAG
2. Watch it run every 2 minutes
3. Wait 3-5 minutes for synthetic latency data to accumulate
4. The pipeline will detect an SLA breach and create a change request

### Step 5: Check for Change Request
```bash
# Wait until this file appears (usually 3-5 minutes)
ls -lh artifacts/change_request.json

# View the change request
cat artifacts/change_request.json | jq
```

### Step 6: Deploy Network Configuration
```bash
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml
```

This will:
- Run Terraform to provision infrastructure (simulated)
- Render Cisco IOS configurations from Jinja2 templates
- Perform mock deployment (no real devices needed)
- Run validation checks
- Generate deployment report

### Step 7: View Results
```bash
# Check rendered network configs
ls -lh network/cisco_ios/rendered/

# View a config
cat network/cisco_ios/rendered/EDGE_ROUTER_01-baseline.cfg

# Check deployment report
cat artifacts/deploy_report.json | jq

# Check validation report
cat artifacts/validation_report.json | jq
```

### Step 8: Test Rollback
```bash
ansible-playbook ansible/rollback.yml -i ansible/inventory/dev.yml
```

### Step 9: Stop the Platform
```bash
./scripts/local_down.sh
```

---

## What You Just Did

1. **Deployed a complete monitoring platform** with synthetic latency generation
2. **Automated SLA breach detection** via Airflow pipeline
3. **Generated network configurations** from templates with real QoS policies
4. **Validated compliance** with security and configuration standards
5. **Simulated deployment** with full audit trail
6. **Tested rollback** procedure

All of this demonstrates:
- GitOps workflow
- Infrastructure as Code (Terraform)
- Configuration as Code (Ansible + Jinja2)
- Automated monitoring and alerting
- Controlled change management
- Compliance validation
- Quick rollback capabilities

---

## Next Steps

### Explore the Codebase

```bash
# View architecture diagram
cat architecture/diagram.mmd

# Read runbooks
ls -l runbooks/

# Check service catalog
ls -l catalog/

# Explore Terraform modules
ls -l terraform/modules/
```

### Modify Configuration

```bash
# Change QoS policy
vim ansible/inventory/dev.yml
# Edit qos_policy section

# Add a new device
vim ansible/inventory/dev.yml
# Add to cisco_devices list

# Redeploy
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml
```

### Run Tests

```bash
./scripts/smoke_test.sh
```

### View Metrics

```bash
# Current metrics
curl http://localhost:5000/metrics/summary | jq

# Last 100 data points
curl http://localhost:5000/metrics/latency | jq
```

### Adjust Latency Generation

Edit `docker/latency-agent/generate_latency.py`:
```python
BASE_LATENCY = 150  # Change from 100 to 150ms
SPIKE_PROBABILITY = 0.3  # Increase spike frequency
```

Then restart:
```bash
docker-compose restart latency-agent
```

---

## Understanding the Demo

### Synthetic Data Flow

1. **latency-agent** generates synthetic latency metrics every 10 seconds
2. **metrics-api** serves metrics via REST API
3. **Airflow DAG** reads metrics every 2 minutes and:
   - Computes percentiles (P50, P95, P99)
   - Checks if P95 > 200ms (SLA breach)
   - Creates change request if breach detected
4. **Ansible** reads change request and:
   - Provisions infrastructure (Terraform)
   - Renders network configs
   - Deploys (mock mode)
   - Validates

### Key Files

| File | Purpose |
|------|---------|
| `airflow/dags/latency_pipeline.py` | Monitoring pipeline logic |
| `ansible/deploy.yml` | Main deployment orchestration |
| `terraform/main.tf` | Infrastructure definition |
| `network/cisco_ios/templates/*.j2` | Network device templates |
| `runbooks/*.md` | Incident response procedures |

---

## Troubleshooting

### Services won't start
```bash
# Check logs
docker-compose logs

# Check specific service
docker-compose logs airflow-webserver
docker-compose logs metrics-api
```

### No change request created
```bash
# Check if latency metrics exist
cat artifacts/latency_metrics.json | jq

# Verify metrics API is working
curl http://localhost:5000/metrics/summary

# Check Airflow DAG logs
docker-compose logs airflow-scheduler | grep latency
```

### Ansible fails
```bash
# Run with verbose output
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml -vvv

# Check Terraform installation
terraform version

# Check Ansible syntax
ansible-playbook --syntax-check ansible/deploy.yml
```

### Port conflicts
```bash
# If port 8080 or 5000 already in use
# Edit docker-compose.yml and change ports:
#   8080:8080 -> 8081:8080
#   5000:5000 -> 5001:5000
```

---

## Production Considerations

This demo uses:
- Local backend for Terraform state
- Mock deployment mode for network configs
- Synthetic latency data
- Placeholders for secrets

For production:
1. **Terraform**: Use S3 backend with DynamoDB locking
2. **Ansible**: Set `deploy_mode: real` and configure device access
3. **Secrets**: Use HashiCorp Vault or AWS Secrets Manager
4. **Monitoring**: Connect to real endpoints
5. **Alerting**: Integrate PagerDuty, Slack, email

---

## Getting Help

- **Documentation**: See [README.md](README.md) for comprehensive docs
- **Runbooks**: Check `runbooks/` for incident procedures
- **Architecture**: Review `architecture/diagram.mmd`
- **Service Catalog**: Explore `catalog/` for service definitions

---

## Clean Up

Remove all containers and volumes:
```bash
docker-compose down -v
```

This will delete all data. To restart fresh:
```bash
./scripts/local_up.sh
```

---

**Enjoy exploring the platform!**

For questions or issues, check the comprehensive [README.md](README.md).
