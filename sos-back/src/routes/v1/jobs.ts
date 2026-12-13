import express, { Request, Response, NextFunction } from "express"
import crypto from "crypto"
import { sendAppointmentReminders } from "../../jobs/reminders"

const router = express.Router()

/**
 * Las tareas programadas no tienen usuario: se autentican con un secreto
 * compartido (CRON_SECRET) en el encabezado Authorization. Sin el secreto
 * configurado, la ruta queda cerrada.
 */
export const requireCronSecret = (req: Request, res: Response, next: NextFunction) => {
	const secret = process.env.CRON_SECRET
	if (!secret) {
		return res.status(503).json({ msg: "Tareas programadas no configuradas" })
	}
	const given = Buffer.from(req.headers.authorization || "")
	const expected = Buffer.from(`Bearer ${secret}`)
	if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
		return res.status(401).json({ msg: "No autorizado" })
	}
	next()
}

router.post("/reminders", requireCronSecret, async (_req: Request, res: Response) => {
	try {
		const result = await sendAppointmentReminders()
		res.json({ data: result })
	} catch (error) {
		console.error(error)
		res.status(500).json({ msg: "No se pudieron enviar los recordatorios" })
	}
})

export default router
