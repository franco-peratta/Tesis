import { prisma } from "../config/db"
import { sendEmail } from "../email"
import { formatDateEs } from "../controllers/appointment"

// Los turnos se guardan con la fecha y la hora de Argentina, sin zona horaria.
const TIME_ZONE = "America/Argentina/Buenos_Aires"

/** "YYYY-MM-DD" del día siguiente a `now`, según la hora de Argentina. */
export const tomorrowInArgentina = (now = new Date()) => {
	// en-CA formatea como YYYY-MM-DD.
	const today = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now)
	const [y, m, d] = today.split("-").map(Number)
	return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10)
}

/**
 * Manda el recordatorio a los pacientes con turno pendiente mañana. Lo dispara
 * una tarea programada externa (ver .github/workflows/recordatorios.yml): el
 * servidor de Render se duerme cuando no tiene tráfico, así que un temporizador
 * interno no correría. Marca cada turno avisado, así que se puede llamar más de
 * una vez el mismo día sin mandar mails repetidos.
 */
export const sendAppointmentReminders = async (now = new Date()) => {
	const date = tomorrowInArgentina(now)
	const appointments = await prisma.appointment.findMany({
		where: { date, status: "espera", reminderSentAt: null },
		include: {
			patient: { select: { name: true, user: { select: { email: true } } } },
			provider: { select: { name: true } }
		},
		orderBy: { time: "asc" }
	})

	let sent = 0
	for (const appointment of appointments) {
		const ok = await sendEmail(
			appointment.patient.user.email,
			"Recordatorio: mañana tiene turno en Salud Online Solidaria",
			"appointment_reminder",
			{
				nombre: appointment.patient.name,
				medico: appointment.provider?.name || "su médico",
				fecha: formatDateEs(appointment.date),
				hora: appointment.time,
				app_url: process.env.PATIENT_APP_URL || "https://tesis-7gu6.vercel.app"
			}
		)
		// Si el mail falla, el turno queda sin marcar y se reintenta en la
		// próxima ejecución.
		if (ok) {
			await prisma.appointment.update({
				where: { id: appointment.id },
				data: { reminderSentAt: new Date() }
			})
			sent++
		}
	}

	return { date, pending: appointments.length, sent }
}
