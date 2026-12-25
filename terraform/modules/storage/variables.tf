variable "name_prefix" {
  type = string
}
variable "env" {
  type    = string
  default = "prod"
}
variable "tags" {
  type    = map(string)
  default = {}
}
