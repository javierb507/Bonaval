# Monasterio de Santa María de Bonaval — Modelo y Reconstrucción 3D (`v1.1.0`)

> *«Aliquid amplius invenies in silvis quam in libris; ligna et lapides docebunt te quod a magistris audire non possis.»*
>
> *(«Encontrarás algo más en los bosques que en los libros; los árboles y las piedras te enseñarán lo que no puedes oír de los maestros.»)*
>
> — **San Bernardo de Claraval** *(inspirador de la espiritualidad y la arquitectura austera del Císter, s. XII)*

Visor 3D interactivo realista del **Monasterio de Santa María de Bonaval** (Retiendas, Guadalajara, `40.9671°N, -3.2952°W`, **830 m s.n.m.**), cenobio cisterciense fundado en 1164 junto al río Jarama. Construido con **Three.js**, **TypeScript** y **Vite**, combina **ortofoto aérea real IGN PNOA (`2048×2048 px`, `CC-BY 4.0`)**, **Modelo Digital de Elevación real (DEM)**, modo dual **Ruinas actuales / Reconstrucción histórica / Comparar**, **capa científica de meteorización salina (MSI)**, **Tour Interior 360° con minimapa 2D y audioguía neuronal en español**, soporte **WebXR (VR) / AR (`.usdz`)** y exportación directa a `.glb` / `.gltf`.

> **Demo online (GitHub Pages):** https://javierb507.github.io/Bonaval/ *(despliegue automático vía GitHub Actions — ver [docs/DESPLIEGUE_Y_VR_AR.md](docs/DESPLIEGUE_Y_VR_AR.md))*

![Vista aérea de la reconstrucción histórica del Monasterio de Bonaval sobre ortofoto IGN PNOA](docs/screenshots/01-reconstruccion-aerea.png)

---

## Galería de vistas (`v1.1.0`)

### Estado actual (Ruinas consolidadas) y Portada Sur escultórica
Fábrica histórica real (cabecera triabsidal con bóveda sexpartita, sacristía abovedada, arcos torales, portada sur abocinada con puntas de diamante 3D y capiteles vegetales, rosetón con guardapolvo geométrico, torre de caracol, marcas de cantero y atril de consolidación JCCM 2018).

| Estado actual (Ruinas consolidadas sobre ortofoto IGN PNOA) | Portada Sur con puntas de diamante, Rosetón y sillares con marcas de cantero |
| :---: | :---: |
| ![Ruinas actuales del Monasterio de Bonaval](docs/screenshots/02-ruinas-actuales.png) | ![Portada Sur y Rosetón de Bonaval](docs/screenshots/03-portada-sur-roseton.png) |

### Tour interior 360° con minimapa 2D y audioguía neuronal · Capa científica MSI
Recorrido a escala humana (`1,8 m`) por 8 estancias —incluyendo ascenso animado por la **Torre y Escalera de Caracol**—, **minimapa 2D interactivo en planta**, **locución neuronal en español castellano**, y **capa científica GIS** basada en *Gómez-Heras et al., Sensors 2024 (`PMC11086225`)*.

| Tour interior (Nave Central, Coro, Minimapa 2D y Audioguía) | Capa científica: Deterioro salino y Solidez Mecánica (MSI) |
| :---: | :---: |
| ![Tour interior del Monasterio de Bonaval](docs/screenshots/04-tour-interior.png) | ![Mapa científico MSI de meteorización salina en Bonaval](docs/screenshots/06-capa-cientifica-msi.png) |

### Iluminación monumental nocturna (21:00)

![Iluminación nocturna del Monasterio de Bonaval](docs/screenshots/05-iluminacion-nocturna.png)

---

## Funcionalidades principales

- **Modo dual y comparador en tiempo real:**
  - **Ruinas actuales:** cabecera triabsidal con **bóveda sexpartita** en el presbiterio y bóveda nervada semihexagonal, sacristía norte con bóveda de cañón apuntado, arcos torales abiertos al cielo, fachada sur con portada abocinada, rosetón, escalera de caracol 3D interior, atril interpretativo JCCM 2018 y meteorización salina anisotrópica Sur/Norte.
  - **Reconstrucción histórica (s. XIII–XVI):** tres naves (4 tramos con pilares octogonales y bóvedas de crucería), fachada occidental basilical escalonada, cubiertas cruciformes de teja árabe castellana, cornisas con canecillos, puertas de roble con herrajes, vidrieras en grisalla, sillería de coro, altar mayor, espadaña con campana e hipótesis reconstructiva de claustro norte y Sala Capitular.
  - **Comparar:** deslizador de transición gradual (`0%` → `100%`) para superponer la reconstrucción sobre las ruinas existentes.
- **Capa científica GIS — Deterioro Salino y Solidez Mecánica (MSI):**
  - Basada en el estudio Open Access *Gómez-Heras et al., Sensors 2024 (`PMC11086225`, CC BY 4.0)*: visualiza en falso color el mayor riesgo de cristalización salina (epsomita/hexahidrita) y sobrecalentamiento térmico (`+14 °C`) en los paramentos orientados al Sur frente a la mayor solidez mecánica en las caras Norte.
- **Tour interior 360° con minimapa 2D y audioguía neuronal:**
  - **8 paradas guiadas:** *Pies de la Nave Central*, *Coro Monástico*, *Crucero y Rosetón Sur*, *Capilla Mayor*, *Sacristía Norte*, *Ascenso animado por la Torre de Caracol*, *Mirador Superior de la Torre* y *Galería del Claustro Norte*.
  - **Audioguía neuronal en español castellano** (`es-ES-AlvaroNeural`, 8 pistas MP3 pre-generadas en `public/audio/tour/`, 100 % estática sin API keys) con controles de **velocidad (`0.9× / 1.0× / 1.15×`)**, **volumen**, sincronización automática del modo **Auto-paseo** (`onended`) y *fallback* a `Web Speech API`.
  - **Minimapa 2D interactivo en planta** (posición y cono de mirada en tiempo real + clic en cualquier estancia), círculos interactivos en el suelo, mirada 360° y caminata libre con `WASD` / flechas.
- **Entorno real georreferenciado del Valle del Jarama (Retiendas):**
  - **Ortofoto aérea oficial IGN PNOA (`2048×2048 px`, `CC-BY 4.0 ign.es`)** proyectada píxel a píxel sobre el **Modelo Digital de Elevación real (DEM)** centrado en `40.9671°N, -3.2952°W` (`830 m s.n.m.`).
  - Cielo físico atmosférico (`Sky`) + IBL (`PMREMGenerator`), sombras `4096×4096`, postprocesado `ACESFilmic` + `UnrealBloomPass`, shader GLSL animado para el río Jarama, encinas y chopos con follaje recortado (`alphaTest`), hierba silvestre, rocas calizas esculpidas y bandada de aves serranas animadas.
- **Escultura y materiales PBR con rigor:**
  - Texturas PBR procedurales con **mapas normales Sobel**, **mapas de Ambient Occlusion (AO)**, **marcas de cantero medievales** talladas en relieve, **puntas de diamante 3D** y capiteles vegetales en la Portada Sur.
- **Vuelo cinematográfico, WebXR (VR), Realidad Aumentada (AR) y exportación 3D:**
  - Recorrido automático en dron, modo inmersivo **WebXR (`🥽 VR`)** a escala 1:1, exportación de maqueta **AR Quick Look (`.usdz`)** para iPhone/iPad (`📱 AR`) y descarga `.glb` / `.gltf` con texturas PBR embebidas para **Blender**, **Unreal Engine** o **Unity**.

---

## Instalación y uso local

Requisitos: **Node.js 18+** y **npm**.

```bash
# 1. Clonar el repositorio
git clone https://github.com/javierb507/Bonaval.git
cd Bonaval

# 2. Instalar dependencias
npm install

# 3. Iniciar servidor de desarrollo
npm run dev
```

Abrir en el navegador la URL local que muestre Vite (por defecto `http://localhost:5173`).

### Compilación de producción

```bash
npm run build
npm run preview
```

---

## Estructura del proyecto

```text
Bonaval/
├── index.html                          # Interfaz HUD, minimapa 2D, leyenda MSI y barra de tour
├── public/
│   ├── audio/tour/*.mp3                # 8 locuciones neuronales en español (es-ES-AlvaroNeural)
│   └── textures/retiendas-pnoa-ortho.jpg # Ortofoto aérea real IGN PNOA 2048px (CC-BY 4.0)
├── docs/
│   ├── FUENTES_Y_REFERENCIAS.md        # Fuentes históricas, PMC11086225, JCCM, IGN y fotos CC
│   └── screenshots/                    # Capturas actualizadas del visor 3D (v1.1.0)
└── src/
    ├── main.ts                         # Escena, cámara, postprocesado, vuelo dron y eventos UI
    ├── style.css                       # Estilos HUD glassmórficos
    ├── materials.ts                    # PBR procedural (Sobel, AO, marcas de cantero, shader MSI)
    ├── annotations.ts                  # 7 puntos de interés históricos en 3D
    ├── interiorTour.ts                 # Tour interior 8 paradas, torre, minimapa 2D y audioguía MP3
    ├── exporter.ts                     # Exportador a .glb y .gltf (GLTFExporter)
    ├── architecture/
    │   ├── geometryHelpers.ts          # Bóveda sexpartita, puntas de diamante, canecillos, rosetón
    │   └── bonavalModel.ts             # Ensamblaje dual completo + meteorización Sur/Norte + MSI
    └── environment/
        ├── retiendasDem.json           # DEM real georreferenciado (40.9671°N, -3.2952°W, 830 m)
        └── valleyEnvironment.ts        # Ortofoto IGN PNOA, cielo físico, río Jarama, árboles y aves
```

---

## Fuentes, rigor histórico y licencias

Toda la documentación sobre las fuentes históricas y científicas consultadas (incluyendo el artículo Open Access *Sensors* 2024 `PMC11086225`, la ficha oficial JCCM `node/5477`, ortofoto IGN PNOA `CC-BY 4.0` y galerías CC de Wikimedia Commons) está en:

- [docs/FUENTES_Y_REFERENCIAS.md](docs/FUENTES_Y_REFERENCIAS.md)
- [docs/DESPLIEGUE_Y_VR_AR.md](docs/DESPLIEGUE_Y_VR_AR.md) *(publicación automática en GitHub Pages, modo WebXR VR y Realidad Aumentada `.usdz`)*

---

## Controles rápidos

| Acción | Control |
| --- | --- |
| Rotar vista / Mirar 360° (en tour interior) | Arrastrar clic izquierdo |
| Zoom | Rueda del ratón |
| Desplazar cámara (exterior) | Arrastrar clic derecho |
| Caminar a pie (en tour interior) | `W` `A` `S` `D` o flechas `↑` `↓` `←` `→` |
| Saltar a otra estancia (en tour interior) | Clic en el minimapa 2D o en los anillos dorados del suelo |

---

## Historial de versiones

- **`v1.1.0`** — Ortofoto aérea real IGN PNOA (`2048 px`) + DEM real de Bonaval (`830 m s.n.m.`), entorno natural realista (árboles con follaje `alphaTest` y hierba real), audioguía neuronal en español (`es-ES-AlvaroNeural`) con velocidad/volumen, ascenso por la Torre de Caracol, minimapa 2D interactivo, marcas de cantero, mapas AO, puntas de diamante 3D en Portada Sur, bóveda sexpartita y capa científica de deterioro salino (`MSI`, `PMC11086225`).
- **`v1.0.0`** — Lanzamiento inicial del visor 3D dual (*Ruinas actuales* / *Reconstrucción histórica* / *Comparar*), tour interior base, vuelo cinematográfico y exportación `.glb` / `.gltf`.
