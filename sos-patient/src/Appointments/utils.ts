import dayjs from "dayjs"

type Sortable = { date: string; time: string; status: string }

/** Un turno en espera o en progreso todavía se puede atender o cancelar. */
export const isActive = (a: { status: string }) =>
	a.status === "espera" || a.status === "en_progreso"

/**
 * Primero los turnos activos (espera o en progreso), del más cercano al más
 * lejano; después los cerrados (terminados o cancelados), del más reciente al
 * más viejo. Las fechas son "YYYY-MM-DD" y las horas "HH:mm", así que se
 * comparan como texto.
 */
export const sortAppointments = <T extends Sortable>(list: T[]): T[] =>
	[...list].sort((a, b) => {
		if (isActive(a) !== isActive(b)) return isActive(a) ? -1 : 1
		const cmp = (a.date + a.time).localeCompare(b.date + b.time)
		return isActive(a) ? cmp : -cmp
	})

export const formatStatusName = (status: string) => {
	const str = status.replace(/_/g, " ")
	return str.charAt(0).toUpperCase() + str.slice(1)
}

/** Nombre y color de cada estado, en palabras del paciente. */
export const statusInfo: Record<string, { label: string; color: string }> = {
	espera: { label: "Pendiente", color: "blue" },
	en_progreso: { label: "En curso", color: "gold" },
	terminado: { label: "Terminado", color: "green" },
	cancelado: { label: "Cancelado", color: "red" }
}

/**
 * "Hoy", "Mañana" o "En N días" para los turnos de la próxima semana; nada
 * para el resto. `today` se puede pasar para los tests.
 */
export const relativeDay = (date: string, today = dayjs()) => {
	const diff = dayjs(date, "YYYY-MM-DD").startOf("day").diff(today.startOf("day"), "day")
	if (diff === 0) return "Hoy"
	if (diff === 1) return "Mañana"
	if (diff > 1 && diff < 7) return `En ${diff} días`
	return undefined
}

/**
 * Se puede entrar a la videollamada el día del turno, o antes si el médico ya
 * la empezó (estado "en progreso").
 */
export const canJoin = (a: { date: string; status: string }, today = dayjs()) =>
	a.status === "en_progreso" ||
	(a.status === "espera" && a.date === today.format("YYYY-MM-DD"))
