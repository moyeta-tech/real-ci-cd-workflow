output "cluster_endpoint" {
  description = "endpoint del cluster expuesto por el modulo"
  value       = module.cluster.cluster_endpoint
  sensitive   = true
}
