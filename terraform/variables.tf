variable "cluster_name" {
  description = "Nombre del cluster de kubernetes"
  type        = string
  default     = "pacientes-cluster"
}


variable "network_name" {
  description = "Nombre de la red"
  type        = string
  default     = "pacientes-network"
}

