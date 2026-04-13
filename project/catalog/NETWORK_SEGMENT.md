# Service Catalog: Network Segment Provisioning

**Service ID**: NET-SEG-001
**Category**: Network Infrastructure
**Owner**: Network Architecture Team
**SLA**: 2 business days

---

## Description

Provision a new network segment (VPC, subnets, routing, security) following bank standards. Includes multi-AZ deployment, NAT gateways, network ACLs, and baseline security configuration.

---

## Use Cases

- New application deployment requiring isolated network
- Regional expansion (new data center / region)
- Compliance requirement for network segregation
- Disaster recovery / business continuity

---

## Inputs

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `segment_name` | string | Yes | - | Unique name for the network segment |
| `vpc_cidr` | CIDR | Yes | - | RFC1918 CIDR block (e.g., 10.100.0.0/16) |
| `availability_zones` | list | Yes | - | List of AZs (min 2, recommended 3) |
| `environment` | enum | Yes | - | dev / staging / prod |
| `enable_nat` | boolean | No | true | Enable NAT gateways for private subnets |
| `enable_vpn` | boolean | No | false | Enable VPN gateway |
| `enable_flow_logs` | boolean | No | true | Enable VPC flow logs |
| `tags` | map | No | {} | Additional resource tags |

### Example Input

```yaml
segment_name: trading-platform-prod
vpc_cidr: 10.150.0.0/16
availability_zones:
  - us-east-1a
  - us-east-1b
  - us-east-1c
environment: prod
enable_nat: true
enable_vpn: true
enable_flow_logs: true
tags:
  CostCenter: trading
  Compliance: sox-pci
  DataClassification: confidential
```

---

## Outputs

| Output | Type | Description |
|--------|------|-------------|
| `vpc_id` | string | VPC identifier |
| `vpc_cidr` | CIDR | VPC CIDR block |
| `private_subnet_ids` | list | Private subnet identifiers |
| `public_subnet_ids` | list | Public subnet identifiers |
| `nat_gateway_ips` | list | NAT gateway public IPs |
| `route_table_ids` | map | Route table identifiers by type |
| `security_group_id` | string | Default security group ID |

### Example Output

```json
{
  "vpc_id": "vpc-0a1b2c3d4e5f",
  "vpc_cidr": "10.150.0.0/16",
  "private_subnet_ids": ["subnet-aaa", "subnet-bbb", "subnet-ccc"],
  "public_subnet_ids": ["subnet-xxx", "subnet-yyy", "subnet-zzz"],
  "nat_gateway_ips": ["54.1.2.3", "54.1.2.4", "54.1.2.5"],
  "route_table_ids": {
    "public": "rtb-111",
    "private": ["rtb-222", "rtb-333", "rtb-444"]
  },
  "security_group_id": "sg-0a1b2c3d"
}
```

---

## Provisioning Process

### 1. Request Submission

```bash
# Create request file
cat > network-segment-request.yaml <<EOF
service: network_segment
inputs:
  segment_name: my-new-segment
  vpc_cidr: 10.140.0.0/16
  availability_zones:
    - us-east-1a
    - us-east-1b
  environment: staging
  enable_nat: true
EOF

# Submit request (production would integrate with ServiceNow)
git checkout -b network-segment-my-new-segment
cp network-segment-request.yaml catalog/requests/
git add catalog/requests/network-segment-request.yaml
git commit -m "Request: Network segment for my-new-segment"
git push origin network-segment-my-new-segment
```

### 2. Review & Approval

**Approval Matrix**:
- **Requestor**: Application team
- **Technical Review**: Network architect (mandatory)
- **Security Review**: InfoSec team (mandatory for prod)
- **Final Approval**: Platform lead

**Review Checklist**:
- [ ] CIDR block doesn't overlap with existing networks
- [ ] Follows IP addressing standard
- [ ] Appropriate AZ selection for region
- [ ] Cost estimation approved
- [ ] Security requirements met
- [ ] Compliance requirements documented

### 3. Automated Provisioning

```bash
# Update Terraform variables
cat >> terraform/environments/staging.tfvars <<EOF
segments = {
  my-new-segment = {
    vpc_cidr = "10.140.0.0/16"
    availability_zones = ["us-east-1a", "us-east-1b"]
    enable_nat = true
  }
}
EOF

# Apply Terraform
cd terraform
terraform workspace select staging
terraform plan -var-file=environments/staging.tfvars
terraform apply -var-file=environments/staging.tfvars

# Deploy network baseline
cd ../ansible
ansible-playbook deploy.yml -i inventory/staging.yml \
  -e "segment_name=my-new-segment"
```

### 4. Validation

```bash
# Run validation checks
ansible-playbook ansible/validate.yml -i ansible/inventory/staging.yml

# Verify outputs
cat artifacts/terraform-outputs.json | jq '.my_new_segment'

# Test connectivity
ansible-playbook ansible/connectivity-test.yml
```

### 5. Handoff

- Documentation generated and stored in Confluence
- Network diagram added to architecture repository
- Monitoring dashboards created
- On-call runbook updated
- Handoff meeting with application team

---

## Guardrails

### Automated Validation

- CIDR block validation (RFC1918 only)
- No overlap with existing networks
- Minimum 2 AZs for high availability
- NAT gateway required for production
- Flow logs enabled for production
- Appropriate tagging required

### Cost Controls

| Environment | Monthly Cost Estimate |
|-------------|-----------------------|
| Development | $150-300 |
| Staging | $300-500 |
| Production | $800-1500 |

### Security Controls

- Default security group: deny all inbound, allow all outbound
- Network ACLs: RFC1918 only
- VPC flow logs: enabled by default
- Encryption in transit: required
- VPN/Direct Connect: required for production

---

## Compliance

### Standards Met

- **Bank Network Standard v2.1**: IP addressing, routing, security
- **Cloud Security Policy**: VPC isolation, encryption, logging
- **SOX Controls**: Change management, access control, audit logging
- **PCI-DSS**: Network segmentation, firewall rules

### Audit Trail

All provisioning activities generate:
- Git commit with approval metadata
- Terraform state with change history
- CloudWatch logs for API calls
- ServiceNow change ticket (production)

---

## Troubleshooting

### Common Issues

**Issue**: CIDR overlap error
```bash
# Solution: Use IP calculator to find free CIDR
terraform output -json existing_cidrs
# Select non-overlapping CIDR
```

**Issue**: NAT gateway creation fails
```bash
# Solution: Check EIP quota
aws ec2 describe-account-attributes --attribute-names max-elastic-ips
# Request quota increase if needed
```

**Issue**: Subnet exhaustion
```bash
# Solution: Use smaller subnet mask or larger VPC CIDR
# /16 VPC with /20 subnets = 16 possible subnets
# /16 VPC with /24 subnets = 256 possible subnets
```

---

## Decommissioning

When network segment is no longer needed:

1. **Drain traffic**: Migrate workloads to other segments
2. **Backup**: Export configurations and state
3. **Destroy resources**: Use Terraform destroy
4. **Update documentation**: Mark as decommissioned
5. **Release IP space**: Return CIDR to available pool

```bash
# Decommission process
terraform workspace select staging
terraform destroy -target=module.network_segments["my-new-segment"]
```

---

## SLA

| Metric | Target | Measurement |
|--------|--------|-------------|
| Provisioning Time | <2 business days | From approval to handoff |
| Availability | 99.95% | Monthly uptime |
| Time to Repair | <1 hour | From incident detection to resolution |

---

## Pricing

| Component | Unit Cost | Notes |
|-----------|-----------|-------|
| VPC | Free | No charge for VPC itself |
| NAT Gateway | $0.045/hour + data | Per AZ |
| VPN Gateway | $0.05/hour | If enabled |
| Flow Logs | $0.50/GB | CloudWatch Logs ingestion |

**Estimated Monthly Cost**: $150-1500 depending on configuration and data transfer

---

## Related Services

- [LATENCY_PROBES.md](LATENCY_PROBES.md) - Deploy latency monitoring
- [QOS_ROLLOUT.md](QOS_ROLLOUT.md) - Configure traffic prioritization

---

## Contact

- **Service Owner**: network-arch@bank.example.com
- **Support Channel**: #network-platform
- **On-call**: Check PagerDuty rotation

---

**Version**: 1.0
**Last Updated**: 2026-01-17
**Next Review**: 2026-04-17
