import { Request, Response } from "express"
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"
import crypto from "crypto"
import { getUserByEmail } from "../repos/user"
import { createResetToken, getResetToken, resetPasswordWithToken } from "../repos/passwordReset"
import { sendEmail } from "../email"
import { addPatient } from "../repos/patient"
import { getJwtExpiration, getJwtSecret, JWT_ALGORITHM } from "../config/jwt"

export const MIN_PASSWORD_LENGTH = 8
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const login = async (req: Request, res: Response) => {
	const { email, password } = req.body

	if (!email || !password) {
		return res
			.status(400)
			.send({ error: "Correo electrónico o contraseña incompletos" })
	}

	const user = await getUserByEmail(email)
	if (!user) {
		return res.status(401).send({ error: "Credenciales Incorrectas" })
	}

	const passwordMatch = await bcrypt.compare(password, user.password)

	if (!passwordMatch) {
		return res.status(401).send({ error: "Credenciales Incorrectas" })
	}

	const jwt_body = {
		id: user.id,
		email: user.email,
		role: user.role
	}

	const token = jwt.sign(jwt_body, getJwtSecret(), {
		algorithm: JWT_ALGORITHM,
		expiresIn: getJwtExpiration(),
		notBefore: "0s",
		audience: req.hostname,
		issuer: req.hostname,
		subject: user.id.toString()
	} as jwt.SignOptions)

	const userToReturn = {
		id: user.id,
		email: user.email,
		role: user.role
	}

	res.send({ data: { token, user: userToReturn } })
}

/**
 * Registro público: solo crea pacientes. Antes aceptaba también el rol
 * "provider", y cualquiera podía darse de alta como médico y leer todas las
 * historias clínicas. Los médicos los da de alta un administrador.
 */
export const register = async (req: Request, res: Response) => {
	const { email, password, name, dni, dob, phoneNumber } = req.body

	if (!email || !EMAIL_REGEX.test(email)) {
		return res.status(400).send({ error: "Email inválido" })
	}
	if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
		return res.status(400).send({
			error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
		})
	}
	if (!name || !dni || !dob) {
		return res.status(400).send({ error: "Faltan datos obligatorios" })
	}

	try {
		const user = await getUserByEmail(email)

		if (user) {
			return res.status(409).send({ error: "El usuario ya existe" })
		}

		const patient = await addPatient({
			email,
			password,
			role: "patient",
			name,
			dni,
			dob,
			phoneNumber,
			emr: "",
			created_at: new Date()
		})

		res
			.status(201)
			.send({ data: { id: patient.id }, message: "Usuario creado con exito" })
	} catch (error) {
		console.error(error)
		res.status(500).send({ error: "Algo salio mal" })
	}
}

const RESET_TOKEN_MINUTES = 60
export const FORGOT_PASSWORD_MESSAGE =
	"Si el correo está registrado, le enviamos un enlace para elegir una contraseña nueva. Revise también la carpeta de spam."
const INVALID_LINK_MESSAGE = "El enlace no es válido o ya venció. Pida uno nuevo."

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex")

/**
 * Pedido de recuperación de contraseña. Responde lo mismo exista o no el
 * correo, para que no sirva para averiguar quién tiene cuenta. Por ahora solo
 * para pacientes: a los médicos los gestiona el administrador.
 */
export const forgotPassword = async (req: Request, res: Response) => {
	const { email } = req.body
	if (!email || !EMAIL_REGEX.test(String(email))) {
		return res.status(400).send({ error: "Email inválido" })
	}

	try {
		const user = await getUserByEmail(String(email).trim())
		if (user && user.role === "patient") {
			// El token va solo en el mail; en la base queda su hash.
			const token = crypto.randomBytes(32).toString("base64url")
			const expiresAt = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000)
			await createResetToken(user.id, hashToken(token), expiresAt)

			const appUrl = process.env.PATIENT_APP_URL || "https://tesis-7gu6.vercel.app"
			// Sin await: así la respuesta tarda lo mismo exista o no la cuenta.
			sendEmail(
				user.email,
				"Cambio de contraseña en Salud Online Solidaria",
				"password_reset",
				{ link: `${appUrl}/restablecer-contrasena?token=${token}`, minutos: RESET_TOKEN_MINUTES }
			).catch(console.error)
		}
		res.send({ message: FORGOT_PASSWORD_MESSAGE })
	} catch (error) {
		console.error(error)
		res.status(500).send({ error: "Algo salio mal" })
	}
}

/** Cambia la contraseña con el enlace del mail. */
export const resetPassword = async (req: Request, res: Response) => {
	const { token, password } = req.body
	if (!token || typeof token !== "string") {
		return res.status(400).send({ error: INVALID_LINK_MESSAGE })
	}
	if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
		return res.status(400).send({
			error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
		})
	}

	try {
		const stored = await getResetToken(hashToken(token))
		if (!stored || stored.expiresAt.getTime() < Date.now()) {
			return res.status(400).send({ error: INVALID_LINK_MESSAGE })
		}
		await resetPasswordWithToken(stored.userId, String(password))
		res.send({ message: "Contraseña actualizada. Ya puede iniciar sesión." })
	} catch (error) {
		console.error(error)
		res.status(500).send({ error: "Algo salio mal" })
	}
}
