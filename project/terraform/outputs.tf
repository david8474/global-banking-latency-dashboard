output "vpc_id" {
  description = "VPC identifier"
  value       = module.network.vpc_id
}

output "vpc_cidr" {
  description = "VPC CIDR block"
  value       = module.network.vpc_cidr
}

output "private_subnet_ids" {
  description = "Private subnet identifiers"
  value       = module.network.private_subnet_ids
}

output "public_subnet_ids" {
  description = "Public subnet identifiers"
  value       = module.network.public_subnet_ids
}

output "nat_gateway_ips" {
  description = "NAT gateway public IPs"
  value       = module.network.nat_gateway_ips
}

output "monitoring_role_arn" {
  description = "IAM role ARN for monitoring service"
  value       = module.iam.monitoring_service_role_arn
}

output "deployment_role_arn" {
  description = "IAM role ARN for deployment automation"
  value       = module.iam.deployment_automation_role_arn
}

output "cloudwatch_log_group" {
  description = "CloudWatch log group for platform logs"
  value       = module.monitoring.log_group_name
}

output "latency_alarm_arn" {
  description = "CloudWatch alarm ARN for latency threshold"
  value       = module.monitoring.latency_alarm_arn
}

output "deployment_metadata" {
  description = "Deployment metadata for Ansible consumption"
  value = {
    timestamp        = timestamp()
    environment      = var.environment
    region           = var.aws_region
    project_name     = var.project_name
    vpc_id           = module.network.vpc_id
    monitoring_role  = module.iam.monitoring_service_role_arn
    deployment_role  = module.iam.deployment_automation_role_arn
    latency_threshold = var.latency_threshold_p95_ms
  }
}
