terraform {
  required_providers {
    kind = {
      source = "tehcyx/kind"
    }
  }
}

module "cluster" {
  source                = "./modules/cluster/"
  cluster_name          = var.cluster_name
  endpoint_cluster_port = var.endpoint_cluster_port
}
