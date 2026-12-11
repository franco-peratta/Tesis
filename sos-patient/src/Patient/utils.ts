import dayjs from "dayjs"
import "dayjs/locale/es"

/**
 * Fecha de nacimiento legible ("14 de marzo de 1987"). Acepta "YYYY-MM-DD"
 * (el formato actual) y "DD/MM/YYYY" (registros viejos); si no reconoce el
 * valor lo devuelve tal cual.
 */
export const formatDob = (dob: string) => {
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob)
	const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob)
	const ymd = iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : dmy ? `${dmy[3]}-${dmy[2]}-${dmy[1]}` : null
	if (!ymd) return dob
	const d = dayjs(ymd)
	return d.isValid() ? d.locale("es").format("D [de] MMMM [de] YYYY") : dob
}
