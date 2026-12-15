variable "cluster_name" {
  description = "Nombre del cluster de kubernetes"
  type        = string
  default     = "pacientes-cluster"
}

variable "endpoint_cluster_port" {
  description = "Puerto a usar para el endpoint del cluster"
  type        = number
  default     = 63162
}

