# Root Cause Analysis (RCA) Template

**Incident ID**: [AUTO-GENERATED or TICKET-NUMBER]
**Date**: [YYYY-MM-DD]
**Author**: [Your Name]
**Reviewers**: [Team Members]

---

## Executive Summary

**One-line summary**: [Brief description of the incident]

**Impact**: [Customer-facing impact, internal impact, duration]

**Root Cause**: [Brief statement of root cause]

**Resolution**: [Brief statement of how it was resolved]

---

## Incident Details

### Timeline

| Time (UTC) | Event | Actor |
|------------|-------|-------|
| 10:00:00 | Incident detected by monitoring | Automated |
| 10:01:30 | PagerDuty alert sent | Automated |
| 10:02:15 | Engineer acknowledged | Jane Doe |
| 10:05:00 | Initial investigation started | Jane Doe |
| 10:10:00 | Root cause identified | Jane Doe |
| 10:15:00 | Mitigation applied | Jane Doe |
| 10:20:00 | Verification complete | Jane Doe |
| 10:25:00 | Incident resolved | Jane Doe |

**Total Duration**: [Time from detection to resolution]

### Impact Assessment

**Severity**: [P0 / P1 / P2 / P3]

**Affected Services**:
- [Service 1]: [Impact description]
- [Service 2]: [Impact description]

**User Impact**:
- Total users affected: [Number or %]
- Customer-visible impact: [Yes/No + description]
- Data loss: [None / Partial / Complete]

**Business Impact**:
- Revenue impact: [$Amount or None]
- SLA breach: [Yes/No]
- Regulatory implications: [Yes/No]

---

## What Happened

### Trigger
[Describe what initiated the incident]

Example:
> Deployment of network configuration change at 10:00 UTC caused QoS policy to be misconfigured, resulting in critical banking traffic being deprioritized.

### Detection
[How was the incident detected?]

- Method: [Automated alert / Manual observation / Customer report]
- Tool: [Airflow / CloudWatch / User report]
- Time to detection: [Time from trigger to detection]

### Response
[Describe the response actions taken]

Example:
1. Acknowledged alert in PagerDuty
2. Reviewed Airflow change request
3. Checked recent Git commits
4. Identified misconfigured QoS policy
5. Executed rollback playbook
6. Verified metrics returned to normal

---

## Root Cause Analysis

### The Five Whys

1. **Why did the incident occur?**
   - [Answer]

2. **Why did that happen?**
   - [Answer]

3. **Why did that happen?**
   - [Answer]

4. **Why did that happen?**
   - [Answer]

5. **Why did that happen?**
   - [Answer - This is typically the root cause]

### Root Cause Statement

[Clear, concise statement of the root cause]

Example:
> The QoS policy template contained a typo in the DSCP marking value (ef46 instead of ef), which caused voice traffic to be misclassified. This error was not caught by validation because the validation script only checked for syntax, not for logical correctness of DSCP values.

### Contributing Factors

- [Factor 1]: [Description]
- [Factor 2]: [Description]
- [Factor 3]: [Description]

Example:
- **Insufficient Validation**: Validation checks only verified syntax, not semantic correctness
- **Lack of Testing**: Change was not tested in staging environment before production
- **Code Review Gap**: Pull request reviewer did not catch the typo

---

## What Went Well

- [Positive aspect 1]
- [Positive aspect 2]
- [Positive aspect 3]

Example:
- Monitoring detected the issue within 2 minutes
- Automated rollback procedure worked flawlessly
- MTTR was 50% better than target (5 min vs 10 min target)
- Communication with stakeholders was clear and timely

---

## What Went Wrong

- [Issue 1]
- [Issue 2]
- [Issue 3]

Example:
- Validation did not catch semantic errors
- No staging environment testing performed
- Code review process missed the issue
- Documentation for QoS values was unclear

---

## Corrective Actions

### Immediate (Complete within 24 hours)

| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| [Action 1] | [Name] | [Date] | [Done/In Progress/Blocked] |
| [Action 2] | [Name] | [Date] | [Done/In Progress/Blocked] |

Example:
| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| Add DSCP value validation to validate role | John Smith | 2026-01-18 | Done |
| Update runbook with new validation checks | Jane Doe | 2026-01-18 | Done |
| Send incident summary to stakeholders | Jane Doe | 2026-01-17 | Done |

### Short-term (Complete within 1 week)

| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| [Action 1] | [Name] | [Date] | [Done/In Progress/Blocked] |
| [Action 2] | [Name] | [Date] | [Done/In Progress/Blocked] |

Example:
| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| Create staging environment for network testing | DevOps Team | 2026-01-24 | In Progress |
| Document QoS DSCP values reference | Network Team | 2026-01-20 | In Progress |
| Add semantic validation for all templates | John Smith | 2026-01-22 | Not Started |

### Long-term (Complete within 1 month)

| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| [Action 1] | [Name] | [Date] | [Done/In Progress/Blocked] |
| [Action 2] | [Name] | [Date] | [Done/In Progress/Blocked] |

Example:
| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| Implement automated network config testing framework | DevOps Team | 2026-02-15 | Planning |
| Enhanced code review checklist with semantic checks | Tech Lead | 2026-02-01 | Planning |
| Training session on QoS best practices | Network Team | 2026-02-10 | Planning |

---

## Preventive Measures

[Describe systemic changes to prevent recurrence]

### Process Improvements
- [Improvement 1]
- [Improvement 2]

### Technical Improvements
- [Improvement 1]
- [Improvement 2]

### Training/Documentation
- [Improvement 1]
- [Improvement 2]

Example:
- **Process**: Require staging environment testing for all network changes
- **Technical**: Implement semantic validation for DSCP, route-map, and ACL values
- **Technical**: Add integration tests that verify actual packet marking
- **Training**: Conduct QoS training for all network engineers
- **Documentation**: Create comprehensive QoS reference guide

---

## Lessons Learned

### For the Team
- [Lesson 1]
- [Lesson 2]

### For the Organization
- [Lesson 1]
- [Lesson 2]

Example:
- Syntax validation alone is insufficient; semantic validation is critical
- Staging environments are essential even for configuration-only changes
- Code reviews must include domain experts (network engineer for network changes)
- Documentation must be comprehensive and easily accessible

---

## Metrics

### Incident Metrics

| Metric | Value | Target | Status |
|--------|-------|--------|--------|
| Time to Detect (TTD) | [Duration] | [Target] | [Met/Missed] |
| Time to Acknowledge (TTA) | [Duration] | [Target] | [Met/Missed] |
| Time to Mitigate (TTM) | [Duration] | [Target] | [Met/Missed] |
| Time to Resolve (TTR) | [Duration] | [Target] | [Met/Missed] |

Example:
| Metric | Value | Target | Status |
|--------|-------|--------|--------|
| Time to Detect (TTD) | 2 min | <5 min | ✓ Met |
| Time to Acknowledge (TTA) | 1.5 min | <3 min | ✓ Met |
| Time to Mitigate (TTM) | 5 min | <10 min | ✓ Met |
| Time to Resolve (TTR) | 20 min | <30 min | ✓ Met |

### Service Impact Metrics

| Metric | Before Incident | During Incident | After Mitigation |
|--------|----------------|-----------------|------------------|
| P95 Latency | [Value] | [Value] | [Value] |
| P99 Latency | [Value] | [Value] | [Value] |
| Error Rate | [Value] | [Value] | [Value] |
| Availability | [Value] | [Value] | [Value] |

---

## Appendix

### References
- Incident ticket: [TICKET-123]
- Git commits: [commit-hash-1], [commit-hash-2]
- Monitoring dashboard: [URL]
- Related incidents: [INC-456, INC-789]

### Evidence
- Logs: `artifacts/incident-20260117-logs.txt`
- Configuration diff: `artifacts/incident-20260117-diff.txt`
- Screenshots: `artifacts/incident-20260117-screenshots/`

### Stakeholder Communication
- Initial notification: [Time]
- Status updates: [Times]
- Resolution notification: [Time]
- Channels used: [Slack, Email, PagerDuty]

---

## Sign-off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Incident Commander | [Name] | [Date] | [Approved/Pending] |
| Engineering Lead | [Name] | [Date] | [Approved/Pending] |
| Product Owner | [Name] | [Date] | [Approved/Pending] |
| Security Review | [Name] | [Date] | [Approved/Pending] |

---

**RCA Complete**: [Yes/No]
**Follow-up Review Date**: [Date 1 week after incident]
**Closure Date**: [Date when all actions complete]

---

**Template Version**: 1.0
**Last Updated**: 2026-01-17
