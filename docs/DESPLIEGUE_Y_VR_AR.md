# Despliegue Online (GitHub Pages) y Modos VR / Realidad Aumentada

Esta guía documenta cómo se publica automáticamente el visor 3D del **Monasterio de Santa María de Bonaval** en **GitHub Pages** y cómo utilizar las funciones de **Realidad Virtual (WebXR)** y **Realidad Aumentada (AR)** integradas en el visor.

---

## 1. Publicación automática en GitHub Pages

- **URL pública:** https://javierb507.github.io/Bonaval/
- **Workflow CI/CD:** [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)
- **Configuración de rutas:** [`vite.config.ts`](../vite.config.ts) usa automáticamente `base: '/Bonaval/'` en compilación de producción (`npm run build`) y `'/'` en desarrollo local (`npm run dev`). Todos los assets estáticos (`public/audio/tour/*.mp3` y `public/textures/retiendas-pnoa-ortho.jpg`) se resuelven mediante `import.meta.env.BASE_URL`.

### Cómo funciona el flujo automático
Cada vez que se realiza un `git push` a la rama `main` (o se lanza manualmente desde la pestaña **Actions** en GitHub):
1. GitHub Actions instala las dependencias (`npm ci`) sobre Node.js 22.
2. Ejecuta `npm run build` (verificación estricta de TypeScript + empaquetado Vite en `dist/`).
3. Publica automáticamente la carpeta `dist/` en **GitHub Pages** con certificado **HTTPS** gratuito en menos de 1 minuto.

### Activación única en el repositorio (si no está ya activa)
1. Abrir **https://github.com/javierb507/Bonaval/settings/pages**
2. En **Build and deployment → Source**, seleccionar **`GitHub Actions`**.
3. Guardar y esperar ~1 minuto a que el workflow termine con el check verde en la pestaña **Actions**.

---

## 2. Modo Realidad Virtual (WebXR — `🥽 VR`)

- **Requisitos:** Navegador compatible con **WebXR** (Meta Quest Browser, Apple Vision Pro Safari, navegadores PCVR con SteamVR/OpenXR) accediendo siempre por **HTTPS** (`https://javierb507.github.io/Bonaval/`).
- **Cómo usarlo:**
  1. Abrir la URL pública en el navegador de las gafas VR.
  2. Seleccionar el estado deseado (*Ruinas actuales* o *Reconstrucción*).
  3. Pulsar el botón **`🥽 VR`** en la barra superior para entrar en modo inmersivo a **escala real 1:1** dentro de la nave central frente al crucero.
  4. Para salir de la sesión VR, usar el botón de menú del controlador o pulsar de nuevo **`🥽 VR`**.

---

## 3. Modo Realidad Aumentada (AR — `📱 AR` / `.USDZ` y `.GLB`)

El visor genera sobre la marcha una **maqueta 3D a escala de sobremesa (`1:50`, ~85 cm de anchura)** del estado que tengas visible en pantalla (ruinas o reconstrucción):

- **iPhone / iPad (iOS / iPadOS) y macOS / VisionOS:**
  - Pulsa **`📱 AR`** en la barra superior.
  - El visor exporta el modelo con `USDZExporter` en formato `.usdz`. En Safari de iOS se abre directamente **Apple AR Quick Look** para colocar el monasterio sobre cualquier mesa o superficie real.
- **Android (Scene Viewer) / Blender / Unity / Unreal Engine:**
  - Pulsa **`.GLB`** para descargar el binario glTF 2.0 con texturas PBR embebidas y abrirlo en visores AR de Android o en cualquier software 3D.
