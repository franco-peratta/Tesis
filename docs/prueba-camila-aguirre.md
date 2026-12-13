# Prueba en vivo con la Dra. Camila Aguirre

**Fecha:** diciembre de 2026
**Modalidad:** prueba en vivo de la app para médicos y de la app para pacientes en producción, con la cuenta genérica de médico (`medico.prueba@mail.com`).

Fue la primera prueba con una médica real, antes de distribuir la encuesta. Surgieron cinco problemas, que pasaron al TODO.

## Hallazgos

| # | Área | Lo que pasó | Causa | Gravedad |
|---|---|---|---|---|
| 1 | Pacientes (app del médico) | No se pueden editar los datos de un paciente. | La pantalla de edición existe, pero su ruta (`/pacientes/editar/:id`) está comentada y ningún botón lleva a ella. El backend sí lo permite. | Media: obliga a dar de baja y volver a cargar al paciente para corregir un dato. |
| 2 | Ambas apps | Los botones que guardan, crean o borran no dan señal de que la acción está en curso. | No usan el estado `loading` de antd mientras esperan la respuesta del servidor. | Media: el usuario no sabe si la acción funcionó y puede repetirla. |
| 3 | Turnos / mails | Al crear un turno, el paciente no recibe el mail de aviso. | El plan gratis de Render bloquea los puertos SMTP desde septiembre de 2025; Gmail responde "Connection timeout". El mail, además, tiene textos en inglés y no muestra la hora. | Alta: el paciente no se entera del turno salvo que entre a la app. |
| 4 | Videollamada (app del paciente) | Al entrar a la llamada, Jitsi le pide al paciente una contraseña ("the meeting has been locked"). | La app del médico protege la sala con el DNI del paciente, pero la app del paciente abre Jitsi en otra pestaña sin pasarle la contraseña ni avisarle cuál es. | Alta: bloquea la consulta, que es la función central. |
| 5 | Turnos (app del médico) | No se pueden ver los turnos terminados. | La pantalla muestra solo los turnos en espera o en progreso, sin filtro por estado. | Baja: el historial de turnos no queda accesible desde esa pantalla. |

## Lectura para el informe

- Ninguno de los cinco problemas apareció en las pruebas automatizadas ni en la revisión propia. Dos (3 y 4) dependen del entorno de producción: el bloqueo de Render y el paso del médico al paciente en Jitsi. Esto muestra el valor de probar con usuarios reales en el entorno real.
- Los dos problemas más graves (3 y 4) afectan al paciente, aunque la prueba la hizo una médica: probar el circuito completo, de punta a punta, deja ver fallas que no aparecen probando cada app por separado.
- Los otros tres (1, 2 y 5) son de usabilidad y coinciden con lo que la encuesta pregunta sobre pacientes y turnos (preguntas 1 y 3).

## Estado

| # | Estado |
|---|---|
| 1 | Resuelto en el PR #14: botón "Editar" en el detalle del paciente (nombre, DNI, teléfono y fecha de nacimiento; el email y la contraseña no se tocan). |
| 2 | Resuelto en el PR #14: spinner y bloqueo de clics repetidos en ambas apps. |
| 3 | Resuelto en el PR #14: los mails salen por la API HTTP de Brevo (HTTPS) y el texto del mail se corrigió. Probado con un envío real desde local; falta cargar la clave en Render y probarlo en producción. |
| 4 | Mitigado: el mail del turno avisa que, si la videollamada pide contraseña, es el DNI del paciente. La solución de fondo sigue pendiente. |
| 5 | Resuelto en el PR #14: filtro por estado (en espera, en progreso, terminados, cancelados). |

Los pendientes están en [TODO.md](TODO.md), sección APPS. Al mergear, reemplazar la rama por el número de PR.
