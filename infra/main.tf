locals {
  services = [
    "artifactregistry.googleapis.com",
    "firestore.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "run.googleapis.com",
    "secretmanager.googleapis.com",
    "storage.googleapis.com",
    "sts.googleapis.com",
  ]
  # El nombre del bucket es único en todo Google Cloud; el id del proyecto ya lo es.
  photos_bucket = "${var.project_id}-photos"
}

resource "google_project_service" "api" {
  for_each           = toset(local.services)
  service            = each.value
  disable_on_destroy = false
}

resource "google_firestore_database" "main" {
  name                    = "(default)"
  location_id             = var.region
  type                    = "FIRESTORE_NATIVE"
  delete_protection_state = "DELETE_PROTECTION_ENABLED"

  depends_on = [google_project_service.api]
}

# Borrado automático al vencer el plazo de conservación.
resource "google_firestore_field" "ttl" {
  for_each   = toset(["sellRequests", "appointments", "inquiries", "uploads"])
  database   = google_firestore_database.main.name
  collection = each.value
  field      = "expireAt"

  ttl_config {}
}

resource "google_storage_bucket" "photos" {
  name                        = local.photos_bucket
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"

  # Sin papelera: un borrado a pedido del cliente debe ser definitivo.
  soft_delete_policy {
    retention_duration_seconds = 0
  }

  cors {
    origin          = var.allowed_origins
    method          = ["PUT"]
    response_header = ["content-type", "x-goog-content-length-range", "x-goog-if-generation-match"]
    max_age_seconds = 600
  }

  # Fotos subidas que nunca se enviaron.
  lifecycle_rule {
    condition {
      age            = 1
      matches_prefix = ["uploads/"]
    }
    action {
      type = "Delete"
    }
  }

  lifecycle_rule {
    condition {
      age            = var.retention_days
      matches_prefix = ["photos/"]
    }
    action {
      type = "Delete"
    }
  }

  depends_on = [google_project_service.api]
}

resource "google_secret_manager_secret" "turnstile" {
  count     = var.turnstile_enabled ? 1 : 0
  secret_id = "turnstile-secret"

  replication {
    auto {}
  }

  depends_on = [google_project_service.api]
}
