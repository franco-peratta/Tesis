type Sortable = { date: string; time: string; status: string }

const isActive = (a: Sortable) =>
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
