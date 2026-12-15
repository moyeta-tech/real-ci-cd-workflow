terraform {
  required_providers {
    kind = {
      source = "tehcyx/kind"
    }
  }
}

resource "kind_cluster" "principal" {
  name           = var.cluster_name
  wait_for_ready = true
}
