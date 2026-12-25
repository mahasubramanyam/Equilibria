output "bucket_id" {
  value = aws_s3_bucket.features.id
}
output "bucket_arn" {
  value = aws_s3_bucket.features.arn
}
output "model_bucket_id" {
  value = aws_s3_bucket.models.id
}
output "pod_role_arn" {
  value = aws_iam_role.pod_role.arn
}
