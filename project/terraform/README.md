# Terraform Infrastructure

Infrastructure as Code for the Bank Latency & Stability Platform.

## Structure

```
terraform/
├── versions.tf           # Provider versions and backend config
├── variables.tf          # Input variables
├── main.tf              # Root module composition
├── outputs.tf           # Output values
└── modules/
    ├── network/         # VPC, subnets, routes, NACLs
    ├── iam/            # Service roles with least privilege
    └── monitoring/     # CloudWatch logs, metrics, alarms
```

## Modules

### Network Module
Creates multi-AZ VPC with:
- Private and public subnets across 3 AZs
- NAT gateways for private subnet internet access
- Internet gateway for public subnets
- Network ACLs for additional security layer
- Route tables with proper routing

### IAM Module
Creates service roles with least-privilege policies:
- **Monitoring Service Role**: CloudWatch metrics and logs
- **Deployment Automation Role**: Read-only network access, secrets access

### Monitoring Module
Sets up observability infrastructure:
- CloudWatch log groups with 30-day retention
- Latency P95 metric alarm (threshold: 200ms)
- CloudWatch dashboard for latency visualization
- Log metric filters for error tracking

## Usage

### Initialize
```bash
terraform init
```

### Plan
```bash
terraform plan -out=tfplan
```

### Apply
```bash
terraform apply tfplan
```

### Destroy
```bash
terraform destroy
```

## Outputs

Outputs are saved to `../artifacts/terraform-outputs.json` by Ansible for downstream consumption.

Key outputs:
- VPC ID and CIDR
- Subnet IDs (private and public)
- NAT gateway IPs
- IAM role ARNs
- CloudWatch resources

## State Management

Currently uses local backend for development. For production, migrate to:
- S3 backend with DynamoDB locking
- Remote state with proper access controls
- State encryption at rest

## Security Considerations

- All IAM policies follow least privilege
- Placeholder ARNs use `REPLACE_ME_*` prefixes
- Network ACLs default to RFC1918 ranges only
- No hardcoded secrets or credentials

## Validation

Run validation checks:
```bash
terraform fmt -check
terraform validate
tflint
```
