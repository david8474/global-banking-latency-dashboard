output "log_group_name" {
  description = "CloudWatch log group name"
  value       = aws_cloudwatch_log_group.platform.name
}

output "log_group_arn" {
  description = "CloudWatch log group ARN"
  value       = aws_cloudwatch_log_group.platform.arn
}

output "latency_alarm_arn" {
  description = "Latency P95 alarm ARN"
  value       = var.enable_monitoring ? aws_cloudwatch_metric_alarm.latency_p95[0].arn : null
}

output "dashboard_arn" {
  description = "CloudWatch dashboard ARN"
  value       = var.enable_monitoring ? aws_cloudwatch_dashboard.latency[0].dashboard_arn : null
}
