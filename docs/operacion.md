# Operación, tarifas y respaldos

Este documento cubre el requisito **RNF-17**: actualización mensual de tarifas,
respaldos de la base de datos y distribución de versiones de prueba.

## 1. Actualización mensual de tarifas

**Responsable:** Equipo Zekvolt (definir un responsable único).
**Frecuencia:** el primer día de cada mes.

1. Revisar las resoluciones de la CREG y las tarifas publicadas por cada empresa.
2. Editar `src/data/tariffs.ts`:
   - Actualizar la tabla `TARIFFS`.
   - Cambiar `TARIFFS_UPDATED_AT` (por ejemplo, `2026-12-01`).
   - Cambiar `TARIFFS_UPDATED_LABEL` (por ejemplo, `diciembre de 2026`).
   - Actualizar `TARIFFS_RESPONSIBLE` si cambia la persona.
3. Ejecutar `npm run typecheck` y `npm run lint`.
4. Crear un commit `chore(tarifas): actualizar tarifas de <mes>` y publicar una
   nueva versión si el cambio debe llegar a los usuarios.

La app muestra **"Tarifas de <mes>"** en la tarjeta de consumo de Inicio y en
Ajustes, junto con el responsable.

## 2. Respaldos de la base de datos

Supabase incluye respaldos automáticos según el plan, pero el proyecto mantiene
un respaldo manual con `pg_dump` para tener una copia fuera del proveedor.

**Requisitos:** `pg_dump` instalado y la cadena de conexión de la base de datos
(Supabase → Project Settings → Database → Connection string) en la variable de
entorno `SUPABASE_DB_URL`. No guardes esa cadena en el repositorio.

Windows (PowerShell):

```powershell
$env:SUPABASE_DB_URL = "postgresql://postgres:...@db.<proyecto>.supabase.co:5432/postgres"
npm run backup:db
```

Linux / macOS:

```bash
export SUPABASE_DB_URL="postgresql://postgres:...@db.<proyecto>.supabase.co:5432/postgres"
bash scripts/backup-db.sh
```

Los archivos se guardan en `backups/` con la fecha y hora. Esa carpeta está en
`.gitignore`.

**Frecuencia recomendada:** semanal, y siempre antes de aplicar cambios al
esquema o a las políticas RLS.

## 3. Distribución y versiones

- **Desarrollo:** `npx expo start` y Expo Go.
- **Pruebas (APK):** `npm run build:preview` (perfil `preview`, genera APK).
- **Producción:** `npm run build:production` (perfil `production`, genera AAB).

Antes del primer build:

```bash
npm install -g eas-cli
eas login
eas init            # vincula el proyecto y escribe extra.eas.projectId
```

`app.json` incluye `android.versionCode` e `ios.buildNumber`. El perfil
`production` usa `autoIncrement`, así que EAS sube el número de versión en cada
build. Para pruebas internas, el perfil `preview` genera un APK instalable.

## 4. Cámara y galería

Los permisos nativos se generan con los plugins de `expo-camera` y
`expo-image-picker` configurados en `app.json`. Sin ellos, un build
independiente de Expo Go no tendría acceso a la cámara ni a las fotos.
