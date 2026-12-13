# Capturas de pantalla

Capturas de las dos aplicaciones de la plataforma: la de profesionales (médicos y administrador) y la de pacientes. Sirven de base para la sección del informe que muestra las pantallas y explica para qué sirve cada una.

**Cómo se tomaron**

- Sobre los builds de producción de ambas apps, conectadas a una copia local de la base de datos.
- Todos los datos que aparecen (pacientes, DNI, teléfonos, emails, historia clínica, turnos) son ficticios.
- La app de profesionales se capturó en tamaño de escritorio (1440 × 900).
- La app de pacientes se capturó en tamaño de celular (390 × 844), porque es el dispositivo que usa la mayoría de los pacientes.
- Las capturas de las pantallas largas incluyen la página completa.

---

## App de profesionales — médico

| Archivo | Pantalla | Para qué sirve |
|---|---|---|
| `medico/01-login.png` | Inicio de sesión | Médicos y administrador ingresan con email y contraseña. Si los datos son incorrectos, la app lo indica. Si el servidor no responde, avisa que no pudo conectarse. |
| `medico/02-dashboard.png` | Dashboard | Resumen de la actividad. Muestra la cantidad de pacientes, médicos y turnos, los pacientes nuevos del trimestre y el estado de los turnos: completados en total y en el trimestre, en espera y pendientes desde hoy. |
| `medico/03-pacientes.png` | Listado de pacientes | Lista compartida por todos los médicos, con búsqueda por nombre. Desde acá se abre la ficha de cada paciente o se da de alta uno nuevo. |
| `medico/04-paciente-nuevo.png` | Alta de paciente | Formulario para registrar a un paciente que no se dio de alta por su cuenta, por ejemplo alguien que llamó por teléfono. Pide nombre, DNI, email, teléfono y fecha de nacimiento. |
| `medico/05-paciente-detalle.png` | Ficha del paciente: detalles | Datos personales y turnos del paciente, filtrables por estado. El médico puede cancelar, finalizar o iniciar la llamada solo en sus propios turnos activos. Los turnos con otros médicos se ven, pero sin acciones. |
| `medico/06-paciente-historia-clinica.png` | Ficha del paciente: historia clínica | Editor de la historia clínica, compartida entre los médicos que atienden al paciente. Ofrece una plantilla con los apartados habituales para empezar una historia nueva. |
| `medico/07-paciente-editar.png` | Edición del paciente | Corrección de los datos personales del paciente. |
| `medico/08-turnos.png` | Turnos pendientes | Turnos en espera o en curso del médico, con filtro por fechas y vista de lista o calendario. Desde cada turno se puede iniciar la videollamada, finalizarlo o cancelarlo. |
| `medico/09-turno-nuevo-paciente.png` | Nuevo turno, paso 1 | El médico elige al paciente. La creación del turno es un asistente de tres pasos: paciente, fecha y confirmación. |
| `medico/10-turno-nuevo-fecha.png` | Nuevo turno, paso 2 | Elección de fecha y horario. El calendario solo habilita los días y horarios en que el médico atiende, y descarta los ya ocupados. |
| `medico/11-perfil-y-horarios.png` | Perfil y horarios | Datos del médico y configuración de su disponibilidad semanal: qué días atiende y en qué franjas, hasta cuatro por día. Los pacientes solo pueden pedir turnos dentro de esas franjas. También permite cambiar la contraseña. |
| `medico/12-videollamada.png` | Videollamada | La consulta se hace con Jitsi integrado en la app. Al costado se muestran los datos del paciente y accesos a su historia clínica y a crear un nuevo turno. "Finalizar llamada" vuelve a la ficha del paciente. |
| `medico/13-videollamada-historia-clinica.png` | Historia clínica durante la llamada | El médico consulta y actualiza la historia clínica sin salir de la videollamada. |
| `medico/14-cambiar-contrasena.png` | Cambiar contraseña | Desde su perfil, el médico cambia su contraseña indicando la actual y la nueva dos veces. Solo aparece en el perfil propio: el administrador no puede cambiar la contraseña de otro médico. |

## App de profesionales — administrador

El administrador usa la misma app que los médicos, con permisos adicionales.

| Archivo | Pantalla | Para qué sirve |
|---|---|---|
| `medico/15-admin-dashboard.png` | Dashboard | Las mismas estadísticas que ve el médico, más la sección "Médicos" en el menú. |
| `medico/16-admin-medicos.png` | Médicos | Alta y baja de médicos y edición de sus datos y horarios. El registro público solo crea pacientes; las cuentas de los médicos las crea el administrador. |
| `medico/17-admin-turnos.png` | Turnos de todos los médicos | Los turnos pendientes de todos los profesionales, con el médico de cada uno. El administrador puede reasignar o cancelar turnos. |

## App de pacientes

| Archivo | Pantalla | Para qué sirve |
|---|---|---|
| `paciente/01-login.png` | Inicio de sesión | El paciente ingresa con su email y contraseña. |
| `paciente/02-registro.png` | Registro | Alta de una cuenta nueva: nombre, DNI, fecha de nacimiento, teléfono, email y contraseña, que se pide dos veces para evitar errores de tipeo. |
| `paciente/03-turnos.png` | Mis turnos | Turnos del paciente en dos pestañas: próximos (en espera o en curso) y anteriores (terminados o cancelados). Cada turno muestra la fecha destacada, el estado, la hora y el médico, y avisa si es hoy, mañana o en pocos días. El día del turno aparece el botón para unirse a la videollamada, con el aviso de que la contraseña es el DNI; antes, solo se puede cancelar. |
| `paciente/04-turno-nuevo.png` | Pedir turno | El paciente elige el especialista, y el calendario le muestra solo los días disponibles. Después elige el horario entre los libres. Al confirmar recibe un email con los datos del turno. |
| `paciente/05-perfil.png` | Perfil | Datos personales del paciente, con accesos para editarlos y para cambiar la contraseña. |
| `paciente/06-editar-perfil.png` | Editar perfil | Corrección de los datos personales. |
| `paciente/07-cambiar-contrasena.png` | Cambiar contraseña | Pide la contraseña actual y la nueva dos veces. Permite reemplazar la contraseña inicial que recibe un paciente dado de alta por un médico. |
