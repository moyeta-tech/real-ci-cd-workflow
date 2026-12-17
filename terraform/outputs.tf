output "cluster_endpoint" {
  description = "endpoint del cluster expuesto por el modulo"
  value       = module.cluster.cluster_endpoint
  sensitive   = true
}

output "network_name" {
  description = "Nombre de la red"
  value       = module.network.network_name
}
