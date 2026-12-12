# Zekvolt — Traspaso y estado del proyecto

> Documento para retomar el proyecto después de formatear el computador.
> Última actualización: **12/12/2026**.

---

## 1. Resumen

Zekvolt es una aplicación móvil (React Native + Expo) para estimar el consumo
eléctrico residencial y la factura en Colombia. El código está en GitHub y la
base de datos en Supabase. La versión estable está en `main` y en la rama
`release/v1.0.0`, ambas en el commit `5d071c6`.

**Estado:** app funcional en desarrollo; falta generar el APK y publicar la
release. Hay un problema abierto con el inicio de sesión que se describe en la
sección 9.

---

## 2. Dónde está todo

| Recurso | Ubicación |
|---|---|
| Repositorio | https://github.com/LUISVTP/zekvolt (público) |
| Rama estable | `main` y `release/v1.0.0` |
| Último commit de código | `5d071c6` — 02/12/2026 |
| Proyecto Supabase | ref. `xgnkytyrecrklfaaotjl` (`https://xgnkytyrecrklfaaotjl.supabase.co`) |
| Proveedor de IA | NVIDIA NIM (cuenta del equipo) |
| Documentación del repo | `docs/` |
| Historial de releases | https://github.com/LUISVTP/zekvolt/releases |

Rutas locales antes del formateo (se perderán):

- Código: `C:\Users\pipeb\OneDrive\Documentos\zekvolt_app\zekvolt (reciente)`
- Informe académico: `C:\Users\pipeb\OneDrive\Documentos\zekvolt_app\Zekvolt_Informe_Academico_APA7.docx`
- Extracto del informe: `C:\Users\pipeb\OneDrive\Documentos\zekvolt_app\informe_extract.txt`
- Planificación: `C:\Users\pipeb\Downloads\8c2fbea0-b597-410f-aa56-05dee54fcebe_Zekvolt_Planificacion.pdf`
- Guía del curso: `C:\Users\pipeb\Downloads\Guía de proyecto.pdf`
- Pruebas de usabilidad: `C:\Users\pipeb\OneDrive\Documentos\zekvolt_app\Pruebas de usabilidad.docx`

> **Antes de formatear:** copia los archivos de `Downloads` a OneDrive o súbelos
> a otro lugar. El repositorio solo conserva el código y la documentación
> técnica, no los PDF/Word académicos.

---

## 3. Estado actual (qué funciona)

- Registro e inicio de sesión con Supabase Auth.
- Sesión persistente y cierre de sesión.
- Verificación de correo y recuperación de contraseña por código de 6 dígitos.
- Onboarding: departamento, estrato (1–6) y empresa.
- Actualización del perfil desde Ajustes, persistida en Supabase.
- Inventario manual desde catálogo (43 aparatos, 7 categorías).
- Registro por foto con IA y búsqueda por marca/modelo.
- Validación de vatios atípicos.
- Registro manual cuando falla la IA.
- Eliminación de aparatos.
- Cálculo de kWh mensual, factura estimada en COP, consumo diario y ranking.
- Gráficas de distribución y detalle por aparato.
- Medidor: lectura de referencia, comparación y rechazo de lecturas menores.
- Consejos de ahorro al agregar aparatos.
- Tema claro/oscuro, tamaño de texto (Normal/Grande/Extra grande), alto contraste
  y etiquetas para lectores de pantalla.
- Tutorial guiado con viñetas dentro de cada pantalla.
- Política de privacidad y consentimiento (Ley 1581 de 2012).
- Vigencia y responsable de tarifas visibles.
- Scripts de respaldo (`pg_dump`) y configuración de EAS.

---

## 4. Qué se hizo (historial por bloques)

| Fecha | Bloques |
|---|---|
| 22/10/2026 | Repositorio nuevo, app en TypeScript estricto, esquema Supabase con RLS, documentación, licencia MIT, CI y migración de las 5 releases históricas. |
| 11/11/2026 | Migración a Expo SDK 58; `index.ts`; corrección de login sin sesión; navegación sin componentes en línea; menú en español; cámara y análisis; guardado/eliminación de aparatos; campo de vatios; diálogos con el estilo de la app. |
| 12/11/2026 | Modal de aparatos desplazable y sin cierre accidental; área segura superior; botones del modal visibles. |
| 25/11/2026 | Modelo NVIDIA Nemotron 3.5 Super VL (visión) y Bolt (texto); accesibilidad (texto, contraste, lector); gráficas de consumo; medidor funcional; tutorial de bienvenida. |
| 02/12/2026 | Verificación/recovery por OTP; mensajes de auth claros; tutorial por viñetas; persistencia del perfil (RF12); registro manual ante fallo de IA (RNF-12); privacidad Ley 1581 (RNF-14); tarifas con vigencia, respaldos y EAS (RNF-17); correcciones de navegación tras login/registro. |
| 09–12/2026 | Rama `release/v1.0.0`; revisión de la documentación académica; documento de traspaso. |

**Commits:** 35 en total antes de este documento. Para verlos:

```bash
git log --oneline --date=short
```

---

## 5. Arquitectura y archivos clave

```
App.tsx                 Proveedores: SafeArea, Theme, Tutorial
index.ts                registerRootComponent(App)
src/
  components/           UI, home, appliances, camera, settings, tutorial, legal
  config/env.ts         Variables EXPO_PUBLIC_ sin throw al importar
  data/                 Catálogo, empresas, tarifas, tips
  hooks/                useAuth, useProfile, useAppliances, useCamera, useVision...
  lib/                  supabase.ts (singleton perezoso), nvidia.ts
  navigation/           RootNavigator, AuthNavigator, MainTabNavigator, navigationRef
  screens/              auth/ (Login, Register, Setup, VerifyEmail, Splash)
                        main/ (Home, Appliances, Scan, Meter, Settings)
  services/             auth, profile, appliance, vision, tariff
  styles/               theme.tsx (oscuro/claro, alto contraste, escala de texto)
  types/                Tipos compartidos
  utils/                calculations, formatters, validation, accessibility
supabase/
  schema.sql            Tablas, constraints, RLS y columna de privacidad
  reset.sql             Borra las tablas de Zekvolt (solo para empezar de cero)
docs/
  arquitectura.md, modelo-datos.md, flujo-ia.md, requisitos.md, pruebas.md,
  operacion.md
```

**Flujo de datos:** pantallas → hooks/servicios → Supabase o NVIDIA. El cálculo
de consumo y factura es local en `src/utils/calculations.ts`.

**Fórmula:** `kWh/mes = (vatios del catálogo × horas/día × 30 × cantidad) / 1000`.
La factura multiplica los kWh por la tarifa de la empresa y el estrato.

---

## 6. Configuración

### Variables de entorno (`.env`, no se sube a Git)

| Variable | Dónde se obtiene |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `EXPO_PUBLIC_NVIDIA_API_KEY` | https://build.nvidia.com → API Keys |
| `EXPO_PUBLIC_NVIDIA_MODEL` | `nvidia/nemotron-3.5-super-vl-120b-a12b` |
| `EXPO_PUBLIC_NVIDIA_TEXT_MODEL` | `nvidia/nemotron-3.5-bolt-e4b` |
| `EXPO_PUBLIC_NVIDIA_BASE_URL` | `https://integrate.api.nvidia.com/v1` |
| `EXPO_PUBLIC_NVIDIA_TIMEOUT_MS` | `30000` |

Copia `.env.example` a `.env` y completa los valores. **No subas `.env` al repo.**

### Supabase

- El esquema está en `supabase/schema.sql` (tablas `profiles` y
  `electrodomesticos`, constraints, índices y RLS).
- La columna de consentimiento ya existe:
  `profiles.privacy_accepted_at` (tipo `timestamptz`).
- `mailer_autoconfirm` está en `true` (confirmación de correo desactivada).
- Si vuelves a crear la base, ejecuta `reset.sql` y luego `schema.sql`.
- Para una base existente, el `schema.sql` incluye
  `alter table ... add column if not exists privacy_accepted_at timestamptz`.

### NVIDIA

- Visión: `nvidia/nemotron-3.5-super-vl-120b-a12b` (necesita ~3000 tokens;
  tarda ~13 s).
- Texto: `nvidia/nemotron-3.5-bolt-e4b` (~0.6 s).
- La clave se lee desde `EXPO_PUBLIC_NVIDIA_API_KEY`.
- **Riesgo:** las variables `EXPO_PUBLIC_*` se incrustan en el APK. Para una
  distribución pública hay que mover la llamada a una Edge Function.

### Auth (correo)

- Con la confirmación desactivada, el registro entra directo al onboarding.
- Si se activa, las plantillas de Supabase deben incluir `{{ .Token }}` para
  mostrar el código de 6 dígitos; la app ya tiene la pantalla de verificación.

---

## 7. Cómo ejecutar desde cero (después del formateo)

1. Instala **Node.js 20 o 22**, **Git** y, si vas a compilar localmente, **Java 17**
   y **Android Studio/SDK**.
2. Clona el repositorio con un nombre **sin paréntesis**:
   ```bash
   git clone https://github.com/LUISVTP/zekvolt.git
   cd zekvolt
   ```
3. Instala dependencias:
   ```bash
   npm ci
   ```
4. Crea el `.env`:
   ```bash
   cp .env.example .env
   ```
   Completa las variables de la sección 6.
5. Arranca:
   ```bash
   npx expo start -c
   ```
6. Escanea el QR con **Expo Go** (SDK 58) o abre un emulador.

Verificación:
```bash
npm run typecheck   # debe dar 0 errores
npm run lint        # 0 errores y ~69 advertencias
```

> El lint con errores de alias `@/` ocurre solo si la carpeta del proyecto tiene
> paréntesis en el nombre (por ejemplo, `zekvolt (reciente)`). Clonando como
> `zekvolt` funciona bien.

---

## 8. Generar el APK y publicar la release (pendiente)

Ya existe `eas.json` con los perfiles `development`, `preview` y `production`.
El perfil `preview` genera APK.

1. Instala EAS CLI:
   ```bash
   npm install -g eas-cli
   eas login
   eas init          # vincula el proyecto y escribe extra.eas.projectId
   ```
2. Configura las variables `EXPO_PUBLIC_*` en EAS (no en el repo):
   ```bash
   eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value "..." --environment preview
   ```
   Repite con la clave de Supabase y la de NVIDIA. Alternativamente, usa un
   build local con el `.env`.
3. Genera el APK:
   ```bash
   npm run build:preview
   ```
4. Descarga el APK y publícalo:
   ```bash
   gh release create v1.0.0 ruta/al/zekvolt.apk \
     --title "Zekvolt v1.0.0" \
     --notes "Primera versión estable del rediseño."
   ```

**Decisión pendiente:** incluir o no la clave de NVIDIA en el APK público. Si se
incluye, la IA funciona pero la clave es extraíble. Si no, el escaneo falla.

---

## 9. Problema abierto: inicio de sesión

Al cierre de este documento, la app muestra **“correo o contraseña incorrectos”**
aunque el usuario dice escribir bien los datos. Se verificó:

- Supabase Auth responde (`/auth/v1/health` → 200).
- El registro está habilitado y `mailer_autoconfirm` es `true`.
- Un login falso devuelve `invalid_credentials`, que es el comportamiento normal.

Posibles causas y comprobaciones pendientes:

1. **La app apunta a otro proyecto** que el del panel. Comparar
   `EXPO_PUBLIC_SUPABASE_URL` con Project Settings → API y reiniciar con
   `npx expo start -c`.
2. **El usuario se borró en `profiles` pero no en `Authentication → Users`.**
   Borrar en Authentication.
3. **Contraseña con espacio o carácter distinto.** Probar `prueba1234` sin
   símbolos.
4. **Correo distinto** (mayúsculas, alias, typo).
5. **Revisar Logs → Auth** en Supabase para ver el correo intentado y el error.
6. **Crear un usuario manual** en Authentication → Users con “Auto Confirm” y
   contraseña `prueba1234`, y probar el login.

Si el login sigue fallando, agregar un log temporal en `LoginScreen` para
mostrar `error.code` y la URL del cliente.

---

## 10. Pendientes y problemas conocidos

| Prioridad | Pendiente | Detalle |
|---|---|---|
| Alta | Resolver login | Ver sección 9. |
| Alta | Generar APK y release | Ver sección 8. |
| Alta | Validar horas 0–24 y cantidad > 0 | Hoy el formulario acepta valores fuera de rango. |
| Media | Caché offline | No se pueden ver perfil/inventario sin conexión; solo persisten sesión, tema, medidor y tutorial. |
| Media | Proteger la clave de NVIDIA | Mover la IA a una Edge Function antes de distribuir. |
| Media | Verificar tamaño del APK < 50 MB | RNF-09 sin medir; APK históricos ~113 MB. |
| Media | Pruebas reales de usabilidad | La sección 4 del informe es una simulación; faltan sesiones reales. |
| Media | Actualizar `docs/requisitos.md` | Tiene 14 RF; el ERS actual tiene 16 + RF17–RF20. |
| Media | Cambiar contraseña desde Ajustes | `handleChangePassword` está simulado; la recuperación por código sí funciona. |
| Baja | Consejos en el panel | HU19 solo se muestra al agregar un aparato. |
| Baja | Unificar “Factura estimada” | En Aparatos aparece “Estimado factura”. |
| Baja | Iconos emoji del catálogo | Se ven distinto entre dispositivos. |
| Baja | CI Node 18 | Node 18 está sin soporte; actualizar a 20/22. |
| Baja | iOS 14 | React Native 0.88 exige iOS 15.1; RNF-01 pide iOS 14. |

---

## 11. Seguridad y claves

- El repositorio **no contiene claves**; `.env` está en `.gitignore`.
- **Rota la clave de NVIDIA** (`nvapi-...`) porque se compartió en el chat.
  Genera una nueva en build.nvidia.com y actualiza el `.env`.
- Rota también la clave de Gemini que estaba en el código viejo (`src/config.js`
  de la carpeta original), si aún está activa.
- La `anon`/publishable key de Supabase es pública por diseño; no es un secreto.
- No publiques el `.env` ni capturas con claves.
- Para producción, la IA debe pasar por un backend; el APK no debe llevar la
  clave de NVIDIA.

---

## 12. Checklist para retomar

- [ ] Guardar en OneDrive/GitHub los PDF y Word de `Downloads` y `Documentos`.
- [ ] Formatear el equipo.
- [ ] Instalar Git, Node 20/22 y (opcional) Android Studio.
- [ ] `git clone https://github.com/LUISVTP/zekvolt.git`
- [ ] `npm ci`
- [ ] Crear `.env` con las variables de la sección 6.
- [ ] `npx expo start -c`
- [ ] Revisar el login (sección 9).
- [ ] Confirmar la columna `privacy_accepted_at` en Supabase.
- [ ] Generar el APK (`npm run build:preview`).
- [ ] Crear la release `v1.0.0` y adjuntar el APK.
- [ ] (Opcional) Mover la IA a una Edge Function.

---

## 13. Documentación del repositorio

- [README](README.md) — descripción y puesta en marcha.
- [Arquitectura](docs/arquitectura.md)
- [Modelo de datos](docs/modelo-datos.md)
- [Flujo de IA](docs/flujo-ia.md)
- [Requisitos](docs/requisitos.md)
- [Pruebas](docs/pruebas.md)
- [Operación, tarifas y respaldos](docs/operacion.md)
- [Releases históricas](RELEASES.md)
- [Changelog](CHANGELOG.md)
