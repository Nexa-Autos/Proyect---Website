variable "environment" {
  type        = string
  description = "test o live"

  validation {
    condition     = contains(["test", "live"], var.environment)
    error_message = "El entorno debe ser test o live."
  }
}

variable "project_id" {
  type        = string
  description = "Proyecto de Google Cloud de este entorno. No se escribe en el repositorio."

  validation {
    condition     = can(regex("-(test|live)$", var.project_id))
    error_message = "El id del proyecto debe terminar en -test o -live."
  }
}

variable "region" {
  type = string
}

variable "allowed_origins" {
  type        = list(string)
  description = "Orígenes de la web de este entorno."
}

variable "git_branch" {
  type = string
}

variable "github_repository" {
  type    = string
  default = "Nexa-Autos/Proyect---Website"
}

variable "retention_days" {
  type        = number
  description = "Días que se conservan las solicitudes y sus fotos."
}

variable "max_instances" {
  type = number
}

variable "test_notify_email" {
  type    = string
  default = ""
}

variable "team_notify_email" {
  type    = string
  default = ""
}

variable "turnstile_enabled" {
  type    = bool
  default = false
}
