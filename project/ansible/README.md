# Ansible Orchestration

Configuration orchestration and network automation for the Bank Latency Platform.

## Structure

```
ansible/
├── ansible.cfg              # Ansible configuration
├── deploy.yml              # Main deployment playbook
├── rollback.yml            # Rollback playbook
├── inventory/
│   └── dev.yml            # Development environment inventory
├── group_vars/
│   └── dev.yml            # Development environment variables
├── templates/
│   └── deploy_report.json.j2
└── roles/
    ├── terraform_apply/    # Orchestrates Terraform
    ├── network_render/     # Renders Jinja2 templates
    ├── network_deploy_mock/ # Mock deployment
    └── validate/          # Configuration validation
```

## Playbooks

### deploy.yml
Main deployment orchestration:
1. Reads change requests from Airflow
2. Applies Terraform infrastructure
3. Renders Cisco IOS configurations
4. Deploys configurations (mock or real)
5. Runs validation checks
6. Generates deployment report

### rollback.yml
Rollback orchestration:
1. Finds backup configurations
2. Restores from `.backup/` directory
3. Deploys restored configs
4. Validates rollback
5. Generates rollback report

## Roles

### terraform_apply
- Runs `terraform init`, `validate`, `plan`, `apply`
- Saves outputs to `artifacts/terraform-outputs.json`
- Handles errors gracefully

### network_render
- Backs up existing configs
- Renders Jinja2 templates for each device
- Creates configuration files in `network/cisco_ios/rendered/`

### network_deploy_mock
- Simulates deployment to Cisco devices
- Prints what would be pushed
- Generates mock deployment report
- Safe for testing

### validate
- Security checks (no Telnet, SSH required)
- Compliance checks (NTP, syslog)
- Syntax validation
- Generates validation report

## Usage

### Deploy
```bash
ansible-playbook deploy.yml -i inventory/dev.yml
```

### Rollback
```bash
ansible-playbook rollback.yml -i inventory/dev.yml
```

### Dry Run
```bash
ansible-playbook deploy.yml -i inventory/dev.yml --check
```

### Verbose Output
```bash
ansible-playbook deploy.yml -i inventory/dev.yml -vvv
```

## Configuration

### Inventory Variables
Key variables in `inventory/dev.yml`:
- `cisco_devices`: List of network devices
- `qos_policy`: QoS configuration
- `ntp_servers`: NTP server list
- `syslog_servers`: Syslog server list

### Group Variables
Key variables in `group_vars/dev.yml`:
- `deploy_mode`: `mock` or `real`
- `validation_enabled`: Enable/disable validation
- `terraform_apply`: Enable/disable Terraform

## Mock vs Real Mode

### Mock Mode (Default)
- No actual device connections
- Safe for testing
- Prints what would be deployed
- Use: `deploy_mode: mock`

### Real Mode (Future)
- Connects to actual Cisco devices
- Uses `ansible.netcommon.cli_config`
- Requires device credentials
- Use: `deploy_mode: real`

## Integration Points

### With Airflow
- Reads `artifacts/change_request.json`
- Triggered by SLA breaches

### With Terraform
- Orchestrates Terraform apply
- Consumes Terraform outputs

### With Git
- Configs stored in Git
- Rollback uses Git history

## Security

- No hardcoded credentials
- Secrets via environment variables
- SSH key authentication (real mode)
- Audit trail via Git commits

## Validation

Validation checks:
- No Telnet transport
- SSH v2 required
- NTP servers configured
- Syslog servers configured
- Basic syntax correctness

## Future Enhancements

- Real device integration via `ansible.netcommon`
- Pre-deployment testing in lab environment
- Configuration diffing before apply
- Integration with ServiceNow
