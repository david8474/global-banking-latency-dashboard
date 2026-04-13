variable "environment" {
  description = "Environment name"
  type        = string
}

variable "project_name" {
  description = "Project name"
  type        = string
}

variable "latency_threshold_p95_ms" {
  description = "Latency threshold for P95 in milliseconds"
  type        = number
}

variable "enable_monitoring" {
  description = "Enable monitoring resources"
  type        = bool
}

variable "vpc_id" {
  description = "VPC ID for monitoring resources"
  type        = string
}

variable "tags" {
  description = "Resource tags"
  type        = map(string)
}
