output "cluster_endpoint" {
  description = "Endpoint del cluster"
  value       = kind_cluster.principal.endpoint
}
