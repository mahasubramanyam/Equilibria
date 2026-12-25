output "vpc_id" {
  value = module.vpc.vpc_id
}
output "private_subnet_ids" {
  value = module.vpc.private_subnet_ids
}
output "feature_store_bucket" {
  value = module.storage.bucket_id
}
output "model_artifacts_bucket" {
  value = module.storage.model_bucket_id
}
output "redis_endpoint" {
  value     = module.redis.endpoint
  sensitive = true
}
output "redis_port" {
  value = module.redis.port
}
output "eks_cluster_name" {
  value = module.kubernetes.cluster_name
}
output "eks_endpoint" {
  value = module.kubernetes.cluster_endpoint
}
