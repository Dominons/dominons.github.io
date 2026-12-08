# SECURITY

## Reportar una vulnerabilidad
Por favor, NO abras un issue público para reportar vulnerabilidades. Reporta cualquier vulnerabilidad por mensaje directo (DM) en Discord a @DANIFU777.

## Alcance
Esta aplicación es 100% client-side: estática (HTML / CSS / JavaScript) y desplegada en GitHub Pages. No existe un backend propio en este repositorio. 

El proyecto Firebase utilizado por la aplicación ya tiene configuradas las reglas de seguridad de Firestore/Realtime Database y App Check. Las reglas de Firebase autorizan a cada usuario únicamente a acceder y modificar sus propios datos. Los cambios hechos desde DevTools o la consola del navegador siguen sujetos a esas mismas reglas: modificar el cliente no otorga permisos para leer o escribir datos de otros usuarios. App Check está habilitado para el proyecto.

Las claves de API utilizadas por la funcionalidad de asistente (Gemini) se almacenan cifradas en el navegador de cada usuario (localStorage) usando AES‑GCM cuando está disponible; este valor nunca se guarda en el repositorio ni en servidores controlados por este proyecto.

## Lo que NO es vulnerabilidad
- Que un usuario vea su propia API key en DevTools: si alguien inicia sesión y guarda su propia API key, esa clave es privada del usuario y verla en las herramientas del navegador no se considera una vulnerabilidad del proyecto.
- Que Firebase muestre su `apiKey` en el cliente: Firebase Web expone el campo `apiKey` en el cliente por diseño; no es una credencial administrativa. El acceso a datos se controla con las reglas configuradas en Firebase y la autenticación, también para solicitudes originadas desde la consola del navegador.

## No subir secrets al repo
No comitees archivos con secretos (por ejemplo `.env`, claves privadas, tokens, o cualquier credencial). Si necesitas configuraciones privadas, introdúcelas mediante variables de entorno durante el despliegue o en un servicio seguro fuera del repositorio.
