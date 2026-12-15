output "cluster_endpoint" {
  description = "Endpoint del cluster"
  value       = "https://127.0.0.1:${var.endpoint_cluster_port}"
}
