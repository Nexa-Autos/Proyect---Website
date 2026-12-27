# Infraestructura y backend

Dos proyectos de Google Cloud separados, TEST (`...-test`) y LIVE (`...-live`), con el mismo código y
nada compartido: base de datos, fotos, cuentas de servicio y permisos propios. **Todavía no existen**:
nada de esto se ha aplicado en la nube.

Este repositorio es público: no escribas aquí ids de proyecto, correos ni claves.

## Trabajar en local

Requiere Node 22, Java 25 y Docker. No usa ninguna cuenta de Google.

```sh
npm ci
cp backend/.env.example backend/.env.local
npm run emulators -w @nexa/backend        # deja corriendo Firestore y Storage
npm run dev -w @nexa/backend              # en otra terminal, API en http://localhost:8080
npm test -w @nexa/backend                 # pruebas rápidas
npm run test:emulators -w @nexa/backend   # recorrido completo (con los emuladores apagados)
```

El bucket del emulador se crea una vez por sesión:

```sh
curl -X POST "http://localhost:4443/storage/v1/b" -H "content-type: application/json" \
  -d '{"name":"demo-nexa-test-photos"}'
```

## Crear un entorno en la nube

Se repite para cada uno (`test` y `live`), con Terraform y `gcloud auth application-default login`.

1. Crear el proyecto (su id termina en `-test` o `-live`) y vincularle facturación.
2. Crear el bucket del estado de Terraform, activando antes la API de Storage:
   ```sh
   gcloud services enable storage.googleapis.com serviceusage.googleapis.com --project ID
   gcloud storage buckets create gs://ID-tfstate --project ID --location us-east1 \
     --uniform-bucket-level-access --public-access-prevention
   ```
3. Aplicar:
   ```sh
   cd infra
   export TF_VAR_project_id=ID
   export TF_VAR_test_notify_email=casilla-de-pruebas@...   # solo TEST
   export TF_VAR_team_notify_email=equipo@...               # solo LIVE
   terraform init -reconfigure -backend-config=bucket=ID-tfstate
   terraform apply -var-file=env/test.tfvars
   ```

## Conectar GitHub

En el repositorio, Settings:

- **Environments**: `test` y `live`. En `live`, permitir despliegues solo desde `main`.
- En cada uno, **Secrets**: `GCP_PROJECT_ID`, `GCP_WORKLOAD_IDENTITY_PROVIDER` y
  `GCP_DEPLOY_SERVICE_ACCOUNT` (los dos últimos salen de `terraform output`).
- **Variables** del repositorio: `DEPLOY_TEST=true` y, cuando toque, `DEPLOY_LIVE=true`.

A partir de ahí, subir a `test` publica en TEST y el paso a `main` publica en LIVE.
La web usa la API cuando existen las variables del repositorio `TEST_API_URL` y `LIVE_API_URL`
(salida `api_url` de Terraform, sin `/v1`).

## Turnstile (opcional)

Desactivado. Para activarlo hace falta que la web envíe el token. Después:
`turnstile_enabled = true`, aplicar, y guardar la clave secreta con
`gcloud secrets versions add turnstile-secret --data-file=-` antes de desplegar.
El primer `apply` crea el secreto vacío: añade la versión y vuelve a aplicar.

## Datos personales

- Cada solicitud guarda la fecha y versión del consentimiento y se borra sola al pasar `retention_days`.
- Borrado a pedido de un cliente (primero sin `--apply` para ver qué encontraría):
  ```sh
  npm run delete-contact -- --project ID --phone 9XXXXXXXX [--apply]
  ```
- Catálogo y contenido de `web/content` en TEST: `npm run seed -w @nexa/backend -- --project ID`.
- La Ley 29733 y el plazo de conservación deben revisarlos un profesional.
