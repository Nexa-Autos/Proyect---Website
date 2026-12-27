locals {
  settings = merge(
    {
      APP_ENV         = var.environment
      GCP_PROJECT_ID  = var.project_id
      ALLOWED_ORIGINS = join(",", var.allowed_origins)
      PHOTOS_BUCKET   = local.photos_bucket
      RETENTION_DAYS  = tostring(var.retention_days)
    },
    var.environment == "test" ? { TEST_NOTIFY_EMAIL = var.test_notify_email } : { TEAM_NOTIFY_EMAIL = var.team_notify_email },
    var.turnstile_enabled ? { TURNSTILE_ENABLED = "true" } : {},
  )
}

resource "google_artifact_registry_repository" "images" {
  repository_id = "api"
  location      = var.region
  format        = "DOCKER"

  cleanup_policies {
    id     = "conservar-recientes"
    action = "KEEP"
    most_recent_versions {
      keep_count = 5
    }
  }

  cleanup_policies {
    id     = "borrar-antiguas"
    action = "DELETE"
    condition {
      older_than = "2592000s"
    }
  }

  depends_on = [google_project_service.api]
}

resource "google_cloud_run_v2_service" "api" {
  name     = "nexa-api"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  # API pública. Así no hace falta dar permisos a "allUsers", que las organizaciones
  # de Google Workspace bloquean por defecto.
  invoker_iam_disabled = true

  template {
    service_account                  = google_service_account.api.email
    max_instance_request_concurrency = 10

    scaling {
      min_instance_count = 0
      max_instance_count = var.max_instances
    }

    containers {
      # Imagen de arranque; GitHub publica la real en cada despliegue.
      image = "us-docker.pkg.dev/cloudrun/container/hello"

      resources {
        limits = {
          cpu    = "1"
          memory = "1Gi"
        }
        cpu_idle = true
      }

      dynamic "env" {
        for_each = local.settings
        content {
          name  = env.key
          value = env.value
        }
      }

      dynamic "env" {
        for_each = google_secret_manager_secret.turnstile
        content {
          name = "TURNSTILE_SECRET"
          value_source {
            secret_key_ref {
              secret  = env.value.secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  lifecycle {
    ignore_changes = [template[0].containers[0].image, client, client_version]

    precondition {
      condition     = endswith(var.project_id, "-${var.environment}")
      error_message = "El proyecto no corresponde al entorno."
    }
    precondition {
      condition     = var.environment == "test" ? var.test_notify_email != "" : var.team_notify_email != ""
      error_message = "Falta el correo de avisos: test_notify_email en TEST, team_notify_email en LIVE."
    }
  }

  depends_on = [google_project_service.api, google_secret_manager_secret_iam_member.api]
}
