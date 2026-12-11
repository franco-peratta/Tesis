import { Request, Response } from "express"
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"
import { getUserByEmail } from "../repos/user"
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
