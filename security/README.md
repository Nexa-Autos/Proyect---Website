# Pruebas de seguridad

El espacio de pruebas es la web de TEST más el workflow `.github/workflows/security.yml`.
Corre al subir a `test`, en cada PR a `main`, cada semana y a mano.

| Qué revisa | Con qué |
| --- | --- |
| Claves filtradas, historial incluido | `checks/secrets.sh` (gitleaks) |
| Workflows y archivos que no deben subirse | `checks/repo.mjs` |
| Dependencias vulnerables | `checks/deps.mjs` (npm audit) |
| CSP, `noindex`, ejemplos en LIVE, mezcla de entornos, envíos simulados | `checks/site.mjs` |
| Código | CodeQL; Semgrep si el repositorio vuelve a ser privado |
| Web de TEST publicada | `checks/zap.sh` (OWASP ZAP baseline, pasivo) |

`site.mjs` corre además dentro de `pages.yml` antes de publicar.

## Reglas

- Gravedad alta o crítica bloquea el paso a LIVE. Media y baja se informan.
- Nunca se analiza LIVE ni un sitio ajeno, y no hay pruebas de carga.
- El repositorio es público: en los registros solo salen categorías y cantidades. El detalle de un fallo sin corregir no se escribe en el repositorio, ni en issues ni en PR.
- Una excepción la aprueba Flavio. Se añade a `exceptions.json` así, con un motivo que no describa el fallo:
  `{ "id": "<huella>", "reason": "...", "approvedBy": "Flavio", "expires": "AAAA-MM-DD" }`

## Antes de subir cambios

```sh
node --test security/tests/*.test.mjs
security/checks/secrets.sh --detail
node security/checks/repo.mjs --detail
node security/checks/deps.mjs --detail
```

## Protección de `main`

En GitHub: **Settings → Rules → Rulesets → New ruleset → Import a ruleset**, elige `security/ruleset-main.json` y pulsa **Create**.
Exige PR, la revisión `Seguridad` en verde, y prohíbe la subida forzada y el borrado.
