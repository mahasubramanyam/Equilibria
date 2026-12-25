variable "name" {
  type = string
}
variable "vpc_id" {
  type = string
}
variable "subnet_ids" {
  type = list(string)
}
variable "cluster_version" {
  type    = string
  default = "1.29"
}
variable "node_instance_type" {
  type    = string
  default = "t3.medium"
}
variable "desired_size" {
  type    = number
  default = 2
}
variable "tags" {
  type    = map(string)
  default = {}
}
