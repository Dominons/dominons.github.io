# Dominons
Un Entorno de Trabajo Unificado — tablero SPA para productividad y análisis crypto (Kanban, Notepad, Quantis Canvas y asistente AI).

[![Web](https://img.shields.io/badge/Web-GitHub%20Pages-blue)](https://dominons.github.io)
[![JS](https://img.shields.io/badge/Vanilla%20JS-ESModules-yellow?logo=javascript&logoColor=black)]
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?logo=firebase&logoColor=black)]
[![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)]
[![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)]
[![License: MIT](https://img.shields.io/badge/License-MIT-green)]

---

## Descripción general
Dominons es una aplicación web SPA enfocada en productividad y análisis para usuarios técnicos. Reúne Kanban para organizar proyectos y tareas, un dashboard con TradingView, Quantis para diagramas y proyectos visuales, un bloc de notas y Gemini como asistente conversacional. Los datos se guardan localmente y, para Premium, algunas herramientas se sincronizan con Firebase.

Principales casos de uso:
- Notas rápidas y sincronización por usuario (local / Firebase para planes Premium).
- Espacio para bocetos / planificación (Quantis canvas).
- Organización de proyectos y tareas en Kanban con columnas de estado, prioridades, fechas límite y búsqueda.
- Chat asistido por Gemini para ayuda contextual dentro de la app.
- Reproductor MP3 local para ambientación.

---

## Planes de membresía

### Plan Normal (Gratuito)
Todas las funciones principales sin sincronización en la nube:
- **Bloc de Notas**: 10 páginas con guardado local
- **Kanban**: hasta 10 proyectos con guardado local
- **Quantis**: 5 proyectos y 10 páginas por proyecto
- **Gemini**: hasta 10 conversaciones con historial local
- **Herramientas de dibujo** incluidas en Quantis
- **Importación y exportación** de datos (JSON) para todas las herramientas

### Plan Premium ($10/mes)
Todo lo del plan Normal **más**:
- **Sincronización automática en la nube (Firebase)** para:
  - Bloc de Notas (Firestore)
  - Kanban (Firestore)
  - Quantis (Firestore)
  - Gemini (Firestore)

---

## Características principales
- Autenticación Google (Firebase Auth).
- Guardado local y en la nube (Firestore) según plan de membresía.
- Quantis: canvas con herramientas de dibujo y guardado local de trazos para todos los planes; Premium lo sincroniza en Firebase.
- Kanban: proyectos con descripción y prioridad; tareas editables con prioridad y fecha límite, movibles entre columnas; Premium lo sincroniza.
- Bloc de notas con pestañas (hasta 10); Premium sincroniza cada nota.
- Panel orbital con reloj, TradingView, calculadora, Pomodoro y reproductor MP3 local.
- Gemini AI: sidebar persistente, guarda API key local, historial de chat; Premium sincroniza el historial.
- Temas de color (6 opciones), animaciones activables/desactivables, responsive mobile/desktop.
- Export/Import JSON disponible en **ambos planes** para Notepad, Kanban y Quantis. Kanban incluye búsqueda, temas y guardado local; Premium sincroniza los proyectos en Firestore.
- Bloc de notas con pestañas y guardado local; Premium sincroniza las notas en Firestore.
- Asistente Gemini (Google Generative Language) con encriptación local de la API key e historial local; Premium sincroniza los chats.
- Reproductor de audio local (arrastrar MP3s).

### Planes y límites

| Plan    | Bloc de Notas | Kanban      | Quantis                        | Gemini   | Persistencia                    |
| ------- | ------------- | ----------- | ------------------------------ | -------- | ------------------------------- |
| Normal  | 10 páginas    | 10 proyectos | 5 proyectos, 10 páginas/proy. | 10 chats | Local + Export/Import JSON      |
| Premium | 10 páginas    | 10 proyectos | 5 proyectos, 10 páginas/proy. | 10 chats | Local + **Sincronización en la nube (Firebase)** |

Ambos planes incluyen herramientas de dibujo en Quantis y exportación/importación JSON para Bloc de Notas, Kanban, Quantis y Gemini.
- Animaciones con GSAP; sistema de temas (claro/oscuro/paletas).

---

## Estructura del repositorio
- index.html — entrada principal SPA
- css/styles.css — estilos completos
- js/
  - 01-firebase.js — integración Firebase, Auth, persistencia y Gemini logic
  - 02-music-player.js — reproductor local
  - 03-spa-router.js — enrutado de vistas
  - 04-config-router.js — configuración y estados
  - 05-dominon.js — lógica general
  - 07-quantis.js — motor del canvas
  - 12-dialog.js — diálogos reutilizables de la interfaz
  - 13-kanban.js — proyectos y tareas Kanban
  - 08-11 ... utilidades y animaciones
- Favicon.png

---

## Tecnologías y librerías
- HTML5, CSS3, ES Modules (Vanilla JavaScript)
- Firebase: Auth, Firestore, Realtime Database, App Check
- Google Generative Language API (Gemini) — vía fetch
- GSAP (animaciones)
- Font Awesome (iconos)
- TradingView embed (iframe)
- Web Crypto API (AES‑GCM fallback XOR para cifrado local)
- LocalStorage para almacenamiento offline / sesiones de guest

---

## Demo
El proyecto está pensado para publicarse con GitHub Pages. Si el repo está configurado, la URL sería:
https://dominons.github.io
(Verifica la rama y ajustes de GitHub Pages en el repositorio.)

---

## Requisitos
- Navegador moderno con soporte ES Modules y Web Crypto (recomendado: Chrome/Edge/Firefox actualizados).
- Para pruebas con persistencia en la nube: cuenta Firebase y proyecto con Auth/Firestore/RTDB configurados.
- Para usar Gemini: API Key de Google AI Studio (Google Generative Language), guardada desde la UI de la app.

---

## Instalación y ejecución local

1. Clona el repositorio:
   git clone https://github.com/Dominons/dominons.github.io.git
   cd dominons.github.io

2. Servir localmente (opciones):
   - Python (rápido):
     python3 -m http.server 8080
     y abrir http://localhost:8080
   - Node (live-server):
     npm install -g live-server
     live-server --port=8080
   - O usa la extensión Live Server de VS Code.

> Nota: la app usa ES modules (scripts type="module") y por eso debe servirse desde HTTP(S); abrir como file:// no funcionará correctamente.

---

## Configuración (Firebase y Gemini)

1. Firebase
   - Crea un proyecto Firebase en https://console.firebase.google.com
   - Habilita Authentication / Sign-in method → Google
   - El proyecto Firebase usado por esta aplicación ya tiene configuradas las reglas de seguridad de Firestore/Realtime Database y App Check. Si conectas otro proyecto Firebase, configura allí sus propias reglas y App Check.
   - Copia la configuración del proyecto (apiKey, authDomain, projectId, databaseURL, storageBucket, messagingSenderId, appId, measurementId)
   - Reemplaza el objeto `firebaseConfig` en `js/01-firebase.js` por tu configuración OR (más seguro) extrae la configuración a un archivo `js/firebase-config.js` y añádelo al .gitignore/localmente inyectado por CI.

2. Google AI (Gemini)
   - Ve a Google AI Studio / Google Cloud Console y genera una API Key con acceso al modelo generativo (asegúrate de las cuotas y permisos).
   - En la UI de la app: abre el panel Gemini y guarda la API key. La app cifra la key (AES-GCM con fallback XOR) y la guarda en localStorage por usuario.
   - En entornos públicos/prod considera un proxy server para esconder la API key y aplicar límites.

3. Restricciones y seguridad
   - La autorización de los datos en la nube se aplica mediante las reglas ya configuradas en Firebase: cada usuario solo puede acceder y modificar sus propios datos. La consola del navegador no concede permisos adicionales; las operaciones se validan en Firebase.
   - App Check también está configurado para el proyecto. La `apiKey` de Firebase es parte de la configuración cliente; no equivale a una credencial con permisos administrativos.

---

## Uso rápido (flujo típico)
1. Abrir la app y click en "Iniciar sesión con Google".
2. Probar bloc de notas: crear pestañas y escribir; en Premium las notas se guardan en Firestore.
3. Abrir Quantis: crear proyecto/páginas y dibujar; todos los trazos se guardan localmente y Premium los sincroniza.
4. Abrir Kanban: crear proyectos, añadir tareas y moverlas por las columnas según su progreso.
5. Asistente Gemini: abrir sidebar, guardar API Key y enviar prompts; las respuestas quedan en el historial local y Premium lo sincroniza.
6. En **cualquier plan**, usar los controles de exportar/importar para mover los datos entre equipos.
7. Reproductor: arrastra MP3s al área de reproducción.

---

## Buenas prácticas y recomendadas antes de desplegar en producción
- No dejar claves sensibles o App Check tokens en el repo público.
- Las reglas de seguridad de Firestore/RTDB y App Check ya están configurados para el proyecto Firebase actual.
- Configurar límites y restricciones en la API Key de Google para Gemini (origin, referer).
- Usar un proceso de build que inyecte configuración desde variables de entorno (GitHub Actions/CD).
- Añadir monitoreo de errores y métricas (Sentry, Google Analytics con privacidad respetada).

---

## Contribuir
1. Haz fork y crea una rama feature/issue: git checkout -b feature/mi-cambio
2. Abre un Pull Request con descripción clara y capturas si aplica.
3. Para cambios mayores: abre un Issue describiendo la propuesta.
4. Mantén el estilo (Vanilla JS modular) y evita introducir dependencias pesadas sin justificación.

---

## Licencia
Este proyecto se distribuye bajo la Licencia MIT. Consulta el archivo `LICENSE` en la raíz para el texto completo.

Copyright (c) 2026 DANIFU777

---

## Contacto
- Repo: https://github.com/Dominons/dominons.github.io
- Autor (información visible en interfaz): @daniFU777

---

## Recursos y referencias
- Firebase: https://firebase.google.com
- Google Generative Language API: https://developers.generativeai.google
- GSAP: https://greensock.com/gsap
- TradingView widget docs
