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
}

module "network" {
  source       = "./modules/network/"
  network_name = var.network_name
}
