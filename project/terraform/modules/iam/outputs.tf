output "monitoring_service_role_arn" {
  description = "Monitoring service IAM role ARN"
  value       = aws_iam_role.monitoring_service.arn
}

output "deployment_automation_role_arn" {
  description = "Deployment automation IAM role ARN"
  value       = aws_iam_role.deployment_automation.arn
}

output "monitoring_service_role_name" {
  description = "Monitoring service IAM role name"
  value       = aws_iam_role.monitoring_service.name
}

output "deployment_automation_role_name" {
  description = "Deployment automation IAM role name"
  value       = aws_iam_role.deployment_automation.name
}
