# Incident Runbook: Credential Suspected Compromise

**Severity**: Critical
**MTTR Target**: 30 minutes
**Owner**: Security Team + DevOps Team

---

## Triggers

- Unusual access patterns detected
- Failed authentication attempts exceeding threshold
- Credential found in public repository
- Security tool alert (e.g., GitGuardian)
- Employee reports suspicious activity
- Terminated employee with active credentials

---

## Immediate Response (0-5 minutes)

### Step 1: Assess Scope

```bash
# Check what credentials may be compromised
# Common types:
# - SSH keys
# - Enable secrets
# - SNMP community strings
# - API tokens
# - Service account passwords

# Check Git history for leaked secrets
git log -S "password" --all
git log -S "secret" --all
git log -S "key" --all

# Review recent commits
git log --oneline -20 --all
```

### Step 2: Immediate Containment

```bash
# Revoke compromised credentials IMMEDIATELY

# For SSH keys (if leaked)
# Remove from authorized_keys on all devices
# Regenerate new keys

# For API tokens
# Rotate in secrets manager
# Update applications with new tokens

# For device passwords
# Change enable secret
# Change user passwords
# Update AAA server
```

---

## Isolation (5-15 minutes)

### Step 3: Disable Compromised Access

#### Network Device Credentials
```bash
# If device credentials compromised:
# Connect to each device and:

# 1. Change enable secret
ROUTER# configure terminal
ROUTER(config)# enable secret <NEW_SECRET>
ROUTER(config)# end
ROUTER# write memory

# 2. Remove compromised user
ROUTER(config)# no username <compromised_user>

# 3. Create new admin user
ROUTER(config)# username <new_admin> privilege 15 secret <NEW_PASSWORD>

# 4. Update AAA if applicable
# Contact security team for RADIUS/TACACS key rotation
```

#### SSH Keys
```bash
# Generate new SSH key pair
ssh-keygen -t rsa -b 4096 -f ~/.ssh/bank_platform_new -C "recovery@bank.example.com"

# Remove old key from devices
# Add new key to authorized_keys
# Update Ansible inventory with new key path
```

#### SNMP Community Strings
```bash
# Update SNMP community in inventory
vim ansible/inventory/dev.yml
# Change: snmp_community: NEW_COMMUNITY_STRING

# Redeploy configurations
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml
```

### Step 4: Review Access Logs

```bash
# Check for unauthorized access
# Review syslog
grep -i "authentication failed" /var/log/syslog

# Check Ansible logs
grep -i "unauthorized" /var/log/ansible.log

# Review Git access logs
git log --all --author="<suspicious_user>"

# Check Docker logs
docker-compose logs | grep -i "auth"
```

---

## Investigation (15-25 minutes)

### Step 5: Determine Impact

```bash
# Check if unauthorized changes were made
git log --since="<compromise_time>" --oneline

# Review recent deployments
cat artifacts/deploy_report.json

# Check for unauthorized network configs
git diff HEAD~5 network/cisco_ios/

# Review Terraform state changes
cd terraform
terraform show | head -50

# Check for new users or roles
grep -r "username" network/cisco_ios/rendered/
```

### Step 6: Identify Attack Vector

Common vectors:
1. **Committed to Git**: Search public repos, Git history
2. **Environment Variables**: Check CI/CD logs, Docker logs
3. **Phishing**: Interview affected user
4. **Insider Threat**: Review access logs, change history
5. **Third-party Breach**: Check vendor notifications

```bash
# Search for credentials in code
git log -p | grep -i "password\|secret\|key" | less

# Check if secrets in .env file
cat .env

# Review CI/CD pipeline logs
cat .github/workflows/ci.yml
```

---

## Remediation (25-30 minutes)

### Step 7: Rotate All Potentially Affected Credentials

```bash
# Create credential rotation checklist
# Mark each as rotated:

# [ ] SSH keys
# [ ] Enable secrets
# [ ] User passwords
# [ ] SNMP community strings
# [ ] API tokens
# [ ] Service account credentials
# [ ] Database passwords
# [ ] NTP authentication keys
```

#### Automated Rotation Script
```bash
#!/bin/bash
# rotate_credentials.sh

echo "Starting credential rotation..."

# Update Ansible inventory with new secrets
# (In production, these would come from vault)

ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml \
  -e "snmp_community=NEW_COMMUNITY" \
  -e "rotation_mode=true"

echo "Credential rotation complete"
```

### Step 8: Deploy Clean Configuration

```bash
# Ensure no compromised secrets in configs
grep -r "REPLACE_ME" network/cisco_ios/rendered/

# Deploy with new credentials
ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml

# Verify deployment
cat artifacts/deploy_report.json
```

---

## Verification (Post-Remediation)

### Step 9: Confirm Security Restored

```bash
# Test new credentials
ssh -i ~/.ssh/bank_platform_new admin@10.100.1.10

# Verify old credentials don't work
# (Should fail authentication)
ssh -i ~/.ssh/bank_platform_old admin@10.100.1.10

# Check monitoring for unusual activity
curl http://localhost:5000/metrics/summary

# Review authentication logs
tail -100 /var/log/auth.log
```

### Step 10: Update Secrets Management

```bash
# Store new credentials in vault (production)
# Never commit secrets to Git

# Update .gitignore
echo "*.key" >> .gitignore
echo "*.pem" >> .gitignore
echo "secrets/" >> .gitignore

# Remove any secrets from Git history
git filter-branch --tree-filter 'rm -f path/to/secret' HEAD

# Force push cleaned history (coordinate with team)
# git push origin --force --all
```

---

## Post-Incident Actions

### 11. Documentation

Complete incident report including:
- Time of detection
- Scope of compromise
- Actions taken
- Timeline
- Root cause
- Preventive measures

Use [RCA_TEMPLATE.md](RCA_TEMPLATE.md)

### 12. Notification

Notify required parties:
- [ ] Security team
- [ ] Compliance team
- [ ] Management
- [ ] Affected users
- [ ] Regulatory bodies (if required)

### 13. Preventive Measures

Implement improvements:
- Enable secret scanning (GitGuardian, GitHub Advanced Security)
- Implement credential rotation policy
- Use secrets management system (HashiCorp Vault, AWS Secrets Manager)
- Mandatory security training
- Regular access reviews
- MFA for all privileged access

---

## Prevention Best Practices

### Never Commit Secrets
```bash
# Use git-secrets to prevent commits
git secrets --install
git secrets --register-aws
git secrets --add 'password.*=.*'
git secrets --add 'secret.*=.*'
```

### Use Environment Variables
```bash
# In .env (never commit this file)
SNMP_COMMUNITY=actual_secret
ENABLE_SECRET=actual_secret

# In code, reference variables
# {{ lookup('env', 'SNMP_COMMUNITY') }}
```

### Implement Secrets Management
```bash
# Use HashiCorp Vault, AWS Secrets Manager, etc.
# Never store secrets in plain text

# Example: Retrieve from vault
vault kv get secret/network/snmp
```

---

## Escalation Path

| Time | Action |
|------|--------|
| 0 min | Security Team + On-call DevOps |
| 10 min | Director of Security |
| 20 min | CISO |
| 30 min | CTO + Legal (if data breach) |
| 1 hour | External security firm (if major breach) |

---

## Severity Classification

| Level | Description | Examples |
|-------|-------------|----------|
| P0 - Critical | Production access, customer data | Admin SSH key, database password |
| P1 - High | Service account, internal systems | SNMP community, API token |
| P2 - Medium | Limited scope, dev environment | Test credentials, dev SSH key |
| P3 - Low | No actual exposure | False positive, expired credential |

---

## Related Runbooks

- [LATENCY_SPIKE.md](LATENCY_SPIKE.md) - Performance issues
- [NETWORK_ROLLBACK.md](NETWORK_ROLLBACK.md) - Configuration rollback
- [RCA_TEMPLATE.md](RCA_TEMPLATE.md) - Incident analysis

---

## Contact Information

- **Security Team**: security@bank.example.com
- **24/7 Security Hotline**: 1-800-SECURITY
- **Slack**: #security-incidents (use for P0/P1)
- **PagerDuty**: Security on-call rotation

---

**Last Updated**: 2026-01-17
**Version**: 1.0
**Reviewers**: Security Team, DevOps Team, Compliance
