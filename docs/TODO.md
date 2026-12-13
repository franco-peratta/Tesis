# TODO

Lista única de pendientes del proyecto: código, producción e informe.

---

## PRUEBAS CON MÉDICOS Y ENCUESTA

- [ ] Pruebas de usabilidad y encuesta con los médicos (las hace Franco). Usan
      todos la cuenta genérica `medico.prueba@mail.com` (contraseña en `.env`).
      Cuando estén los resultados, cargarlos en el informe (ítems siguientes).
- [ ] Reemplazar los resultados ficticios de la sección "Resultados de la
      Encuesta" del informe por las respuestas reales.
- [ ] Ídem con el borrador ficticio de la entrevista a Marco Zani.

---

## APPS

- [ ] Mails por Brevo en producción. El código está en main (PR #14) y la
      clave ya está en `sos-back/.env`; un envío real desde local salió bien.
      Falta: cargar `BREVO_API_KEY` en Render (y borrar `EMAIL_PASSWORD`),
      crear un turno en producción y ver que llegue el mail. Después, generar
      una clave nueva en Brevo y borrar la actual, porque quedó escrita en un
      chat.
- [ ] Videollamada (app del paciente): Jitsi le pide una contraseña al
      paciente. La app del médico protege la sala con el DNI del paciente
      (`sos/src/Videocall/Component.jsx`), pero la app del paciente abre
      `meet.jit.si` en otra pestaña sin pasársela ni avisarle. Opciones:
      embeber la llamada en la app del paciente y pasar el DNI por detrás
      (recomendada), sacar la contraseña o avisarle que es su DNI. Mientras
      tanto, el mail del turno y la pantalla de turnos avisan que la
      contraseña es el DNI.

- [ ] Activar el recordatorio diario en producción (el código ya está):
      generar un valor largo y aleatorio y cargarlo como `CRON_SECRET` en
      las variables de Render y como secreto `CRON_SECRET` del repositorio
      en GitHub (Settings → Secrets and variables → Actions). Después,
      correrlo a mano una vez desde la pestaña Actions ("Recordatorios de
      turnos" → Run workflow) y ver que responda 200. GitHub pausa las tareas
      programadas tras 60 días sin commits en el repositorio.
- [ ] Probar en producción la recuperación de contraseña con una cuenta de
      paciente propia (necesita `BREVO_API_KEY` cargada en Render).
- [ ] Guía rápida de uso integrada en la app del médico, para quienes tienen
      menos familiaridad con la tecnología. (Pospuesta.)
- [ ] Paginar los listados de pacientes y turnos. Toca backend y frontend.
      (Pospuesta: con el volumen actual no hace falta.)
- [ ] Cachear los pedidos del dashboard.

---

## DEUDA TÉCNICA

- [ ] La cookie donde las apps guardan el JWT no tiene `HttpOnly` y se lee con
      `document.cookie`. Arreglarlo implica que el backend emita la cookie con
      `Set-Cookie`, ajustar CORS con credenciales y cambiar el manejo del token
      en las dos apps. Encararlo después de las pruebas con los médicos y
      probarlo de punta a punta: si sale mal, nadie puede entrar.
- [ ] Render arranca el backend con `nodemon` (`npm start`). Para producción
      convendría `node dist/app.js` tras el build, y pasar `nodemon` a
      devDependencies. Requiere cambiar el comando de arranque en Render.

---

## INFORME

Se escribe al final, cuando estén hechas las pruebas y las entrevistas.

- [ ] Incluir la prueba en vivo con la Dra. Camila Aguirre
      ([prueba-camila-aguirre.md](prueba-camila-aguirre.md)): hallazgos,
      causas y los PR que los resuelvan.
- [ ] Caso de prueba CA-10: dice que el mail de confirmación llega, pero en
      producción no llegaba hasta el cambio a Brevo. Volver a probarlo en
      producción y corregir el resultado.

### Contenido visual (comentarios del tutor)

- [ ] Insertar la imagen del diagrama de arquitectura en el Google Doc. Usar la
      versión actual, con Brevo y sin dominios: `docs/arquitectura.png` (en el
      `.md` ya está referenciada).
- [ ] Insertar las capturas de pantalla y su descripción. Están en
      `docs/capturas/`, con un `README.md` que explica para qué sirve cada
      pantalla.

### Dependen de terceros (tienen demora)

- [ ] Reunión con Marco Zani: entrevista formal documentada y ampliar la
      sección.
- [ ] Reuniones con médicos: recopilar los testimonios enviados por WhatsApp y
      enriquecer la sección con citas textuales.

### Redacción

- [ ] Mencionar los arreglos de seguridad donde corresponda, como ejemplos
      concretos de hallazgos del testing:
      - el doble hasheo y el control de acceso de `/user` (PR #3 y #4);
      - el rol de administrador y los permisos por rol (PR #7);
      - el cambio de contraseña con la actual (PR #9).
- [ ] Mencionar las mejoras de usabilidad surgidas de la revisión:
      - mensajes de error y estados de carga (PR #8);
      - textos en español y orden de turnos (PR #10).

### Cierre

- [ ] Introducción: escribir el párrafo final que adelanta el resto del informe
      (dejar para lo último).
- [ ] Revisión general: ortografía, numeración de figuras, formato, consistencia
      de términos.

---

## HECHO

### Producción

- [x] `DEFAULT_PATIENT_PASSWORD` definida en Render (el alta de pacientes desde
      la app del médico la necesita).
- [x] `JWT_SECRET` de producción distinto del de desarrollo: un token firmado
      con el valor viejo devuelve 401.
- [x] Rutas `/user` verificadas en producción tras el deploy.

### Código

- [x] Tests unitarios en las 3 apps (commit `dcb2e04`).
- [x] Fix del doble hasheo de password en el registro de médicos (PR #3).
- [x] Endurecimiento de las rutas `/user` (PR #4): control de identidad, sin
      listado de hashes, password hasheada en el update, sin cambio de rol,
      baja que funciona y password inicial de pacientes fuera del código.
- [x] Historia clínica desactualizada en la videollamada, plantilla con botón
      explícito y configuración de horarios más clara (PR #5).
- [x] Médico genérico para las pruebas de usabilidad (PR #6). Es la cuenta que
      usan todos los médicos en las pruebas, así que no hace falta cargar
      cuentas individuales.
- [x] Rol de administrador con permisos por rol, dentro de la app del médico:
      gestión de médicos, turnos de todos y estadísticas globales. Además:
      registro público solo de pacientes, JWT con secreto obligatorio y HS512,
      límite de intentos de login y corrección de otras vulnerabilidades (PR #7).
- [x] App del paciente adaptada al celular.
- [x] Mensajes de error, estados de carga y textos vacíos según el rol; ante
      una sesión vencida se vuelve al login en vez de quedar en bucle (PR #8).
- [x] Cambio de contraseña desde el perfil del paciente, pidiendo la actual;
      `PUT /user/:id` ya no acepta contraseñas; limpieza del backend:
      `PrismaClient` único, código y parámetros sin uso (PR #9).
- [x] Textos de antd en español en la app del médico, turnos del paciente
      ordenados, fechas legibles, tildes y capturas de pantalla (PR #10).
- [x] Cambio de contraseña también desde el perfil del médico, tildes en el
      login y descripción de las capturas (PR #11). Con el cambio desde el
      perfil (paciente y médico) el tema de contraseñas se considera resuelto;
      la recuperación por email queda fuera del alcance.
- [x] Hallazgos de la prueba con la Dra. Camila Aguirre (PR #14): spinner y
      bloqueo en los botones que esperan al servidor (ambas apps), edición de
      pacientes desde la app del médico (sin email ni contraseña; el detalle
      ahora muestra el teléfono) y filtro por estado en la pantalla de Turnos.
- [x] Mails de turnos por la API HTTP de Brevo en lugar de Gmail por SMTP,
      que Render gratis bloquea; texto del mail corregido (PR #14). El mail
      avisa que la contraseña de la videollamada es el DNI.
- [x] Pantalla de turnos del paciente rediseñada: pestañas de próximos y
      anteriores, tarjetas más claras, botones con texto, unirse solo el día
      del turno y aviso de la contraseña.
- [x] Recordatorio por mail el día anterior al turno, disparado una vez por
      día por GitHub Actions (Render se duerme y un temporizador interno no
      correría), y recuperación de contraseña por mail para pacientes, con
      enlace de un solo uso que vence en una hora.

### Informe — consistencia informe ↔ código

- [x] Actualizar sección de base de datos: Prisma ORM + SQLite (reemplaza MySQL
      + PlanetScale), con el porqué de la migración
- [x] Actualizar sección de Hosting: Vercel (frontends) + Render (REST API)
- [x] Agregar subsección sobre el módulo de notificaciones por email
      (Nodemailer + Gmail + templates HTML). Reescrita con el cambio a
      Brevo y el porqué (PR #14).
- [x] Actualizar sección de Testing con los tests reales implementados
      (Jest + Supertest, Vitest + Testing Library)

### Informe — redacción

- [x] Escenarios de uso concretos paso a paso (sección "Escenarios de uso":
      paciente rural, consulta pediátrica con seguimiento, incorporación de
      médica voluntaria)
- [x] Conclusiones: comparación con las otras soluciones del mercado (tabla
      comparativa + tres observaciones centrales)
- [x] Trabajo a Futuro: redactar sección completa
- [x] Referencias completas y organizadas por categoría (plataformas,
      tecnologías, hosting, marco normativo) — links de leyes y PlanetScale
      verificados
- [x] Antecedentes — E-Consulta, DOC24, Teleconsultas BA, UMA: descripciones
      completas
- [x] Antecedentes: links, costos y evaluación personal de cada plataforma
      (limitaciones, viabilidad solidaria)
- [x] Testing: casos de prueba de aceptación documentados (CA-01 a CA-24)
- [x] Diagrama de arquitectura: `docs/arquitectura.png` (fuente:
      `docs/arquitectura.mmd`). Con Brevo en lugar de Gmail y sin dominios,
      que todavía pueden cambiar.
