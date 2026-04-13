locals {
  common_tags = merge(
    var.tags,
    {
      Environment = var.environment
      Timestamp   = timestamp()
    }
  )
}

module "network" {
  source = "./modules/network"

  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  environment        = var.environment
  project_name       = var.project_name
  tags               = local.common_tags
}

module "iam" {
  source = "./modules/iam"

  environment  = var.environment
  project_name = var.project_name
  tags         = local.common_tags
}

module "monitoring" {
  source = "./modules/monitoring"

  environment              = var.environment
  project_name             = var.project_name
  latency_threshold_p95_ms = var.latency_threshold_p95_ms
  enable_monitoring        = var.enable_monitoring
  vpc_id                   = module.network.vpc_id
  tags                     = local.common_tags
}
