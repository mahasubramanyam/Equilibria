terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
  # Uncomment for remote state in production:
  # backend "s3" {
  #   bucket = "equilibria-tfstate"
  #   key    = "prod/terraform.tfstate"
  #   region = "us-east-1"
  # }
}

provider "aws" {
  region = var.aws_region
}

locals {
  common_tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

module "vpc" {
  source   = "./modules/vpc"
  name     = var.project_name
  cidr     = var.vpc_cidr
  az_count = 2
}

module "storage" {
  source      = "./modules/storage"
  name_prefix = var.project_name
  env         = var.environment
  tags        = local.common_tags
}

module "redis" {
  source       = "./modules/redis"
  name         = var.project_name
  vpc_id       = module.vpc.vpc_id
  subnet_ids   = module.vpc.private_subnet_ids
  allowed_cidr = module.vpc.vpc_cidr_block
  node_type    = var.redis_node_type
  tags         = local.common_tags
}

module "kubernetes" {
  source             = "./modules/kubernetes"
  name               = var.project_name
  vpc_id             = module.vpc.vpc_id
  subnet_ids         = module.vpc.private_subnet_ids
  cluster_version    = var.cluster_version
  node_instance_type = var.node_instance_type
  desired_size       = var.node_desired_size
  tags               = local.common_tags
}
