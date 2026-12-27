# Estos valores se copian como variables del entorno de GitHub (ver README.md).
output "api_url" {
  value = google_cloud_run_v2_service.api.uri
}

output "deploy_service_account" {
  value = google_service_account.deploy.email
}

output "workload_identity_provider" {
  value = google_iam_workload_identity_pool_provider.github.name
}
