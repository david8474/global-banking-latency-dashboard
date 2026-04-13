variable "aws_region" {
  description = "AWS region for resources (synthetic, local mode uses LocalStack)"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "project_name" {
  description = "Project identifier"
  type        = string
  default     = "bank-latency-platform"
}

variable "vpc_cidr" {
  description = "CIDR block for VPC (RFC1918)"
  type        = string
  default     = "10.100.0.0/16"
}

variable "availability_zones" {
  description = "List of availability zones"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b", "us-east-1c"]
}

variable "enable_monitoring" {
  description = "Enable CloudWatch monitoring"
  type        = bool
  default     = true
}

variable "latency_threshold_p95_ms" {
  description = "P95 latency threshold in milliseconds"
  type        = number
  default     = 200
}

variable "tags" {
  description = "Common tags for all resources"
  type        = map(string)
  default = {
    Project     = "bank-latency-platform"
    ManagedBy   = "terraform"
    Environment = "dev"
    Owner       = "devops-team"
    Compliance  = "bank-standards-v2"
  }
}
