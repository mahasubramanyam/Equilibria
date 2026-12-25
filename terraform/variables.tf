variable "project_name" {
  type    = string
  default = "equilibria"
}
variable "environment" {
  type    = string
  default = "prod"
}
variable "aws_region" {
  type    = string
  default = "us-east-1"
}
variable "vpc_cidr" {
  type    = string
  default = "10.0.0.0/16"
}
variable "redis_node_type" {
  type    = string
  default = "cache.t4g.micro"
}
variable "cluster_version" {
  type    = string
  default = "1.29"
}
variable "node_instance_type" {
  type    = string
  default = "t3.medium"
}
variable "node_desired_size" {
  type    = number
  default = 2
}
