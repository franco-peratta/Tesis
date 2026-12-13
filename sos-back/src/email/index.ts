import fs from "fs"

// Los mails salen por la API HTTP de Brevo y no por SMTP: desde septiembre de
// 2025 el plan gratis de Render bloquea los puertos SMTP (25, 465 y 587), y
// Gmail respondía "Connection timeout". La API usa HTTPS (puerto 443).
const BREVO_URL = "https://api.brevo.com/v3/smtp/email"

const emailTemplateMapping = {
	test: "test_template.html",
	appointment_created: "appointment_created.html",
	appointment_reminder: "appointment_reminder.html",
	password_reset: "password_reset.html"
}

type EmailType = keyof typeof emailTemplateMapping

// Los datos (por ejemplo el nombre que el paciente escribe al registrarse) se
// insertan en un HTML: sin escaparlos, alguien podía meter enlaces o marcado
// en los correos que envía SOS.
const escapeHtml = (value: unknown) =>
	String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;")

export const renderTemplate = (type: EmailType, data: Record<string, unknown> = {}) => {
	let html = fs.readFileSync(`src/email/templates/${emailTemplateMapping[type]}`, "utf-8")
	Object.keys(data).forEach((key) => {
		html = html.split(`{{${key}}}`).join(escapeHtml(data[key]))
	})
	return html
}

/**
 * Envía un mail y devuelve si salió. No lanza errores: si falla, lo deja en el
 * log, porque el aviso por mail no debe impedir la acción que lo disparó (por
 * ejemplo, crear un turno).
 */
export async function sendEmail(
	to: string,
	subject: string,
	type: EmailType = "test",
	data: Record<string, unknown> = {}
): Promise<boolean> {
	const apiKey = process.env.BREVO_API_KEY
	const sender = process.env.EMAIL_ADDRESS
	if (!apiKey || !sender) {
		console.warn("Mail no enviado: faltan BREVO_API_KEY o EMAIL_ADDRESS.")
		return false
	}

	try {
		const res = await fetch(BREVO_URL, {
			method: "POST",
			headers: {
				"api-key": apiKey,
				"Content-Type": "application/json",
				Accept: "application/json"
			},
			body: JSON.stringify({
				sender: { email: sender, name: "Salud Online Solidaria" },
				to: [{ email: to }],
				subject,
				htmlContent: renderTemplate(type, data)
			})
		})
		if (!res.ok) {
			console.error(`Error enviando el mail (${res.status}):`, await res.text())
			return false
		}
		console.log("Mail enviado:", (await res.json()).messageId)
		return true
	} catch (error) {
		console.error("Error enviando el mail:", error)
		return false
	}
}
