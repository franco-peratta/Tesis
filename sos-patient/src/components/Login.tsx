import { useState } from "react"
import { Button, Form, Input, Layout, Image, Typography } from "antd"
import { http } from "../http"
import { useAuth } from "../hooks/useAuth"
import { useNavigate, Navigate, Link as RouterLink } from "react-router-dom"
import { useNotifications } from "../hooks/useNotifications"

const { Text, Link } = Typography

const emailRegex =
	// eslint-disable-next-line no-control-regex
	/(?:[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)\])/

interface TForm {
	name: string
	email: string
	dob: string
	dni: string
	phoneNumber: string
	password: string
	password2: string
}

interface TLogin {
	token: string
	user: {
		id: number
		email: string
		role: "patient" | "provider" | "admin"
	}
}

export const Login = () => {
	const navigate = useNavigate()

	const [form] = Form.useForm<TForm>()

	const [mode, setMode] = useState<"login" | "register">("login")
	const [loading, setLoading] = useState(false)

	const { user, signin } = useAuth()

	const { successNotification, errorNotification } = useNotifications()

	if (user) {
		return <Navigate to="/" replace />
	}

	const onFinish = async (values: TForm) => {
		setLoading(true)

		if (mode === "register") {
			const { password2: _password2, ...registerData } = values
			http("POST", "/auth/register", {
				params: registerData
			})
				.then(() => {
					setMode("login")
					successNotification(
						"Por favor, inicie sesión para continuar",
						"Usuario creado exitosamente",
						"topRight"
					)
				})
				.catch((err) => {
					errorNotification(
						"No se pudo crear la cuenta",
						err.status === 409
							? "Ya existe una cuenta con ese email. Inicie sesión."
							: err.message,
						"topRight"
					)
				})
				.finally(() => {
					setLoading(false)
				})
		}

		if (mode === "login") {
			http<TLogin>("POST", "/auth/login", {
				params: { email: values.email, password: values.password }
			})
				.then(({ data }) => {
					// Médicos y administradores usan la app de profesionales.
					if (data.user.role !== "patient") {
						errorNotification(
							"Error",
							"Esta aplicación es para pacientes. Los profesionales ingresan desde su propia app.",
							"topRight"
						)
						return
					}
					signin(data.token, data.user, () => {
						navigate("/")
					})
				})
				.catch((err) => {
					errorNotification(
						"No se pudo iniciar sesión",
						err.status === 401 ? "Email o contraseña incorrectos" : err.message,
						"topRight"
					)
				})
				.finally(() => {
					setLoading(false)
				})
		}
	}

	const onFinishFailed = (errorInfo: any) => {
		console.error("Failed:", errorInfo)
	}

	return (
		<>
			<Layout.Content
				style={{
					display: "flex",
					justifyContent: "center",
					alignItems: "center",
					height: "100%",
					marginTop: mode === "register" ? "2em" : 0,
				}}
			>
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						gap: "2em",
						padding: "2.5em",
						alignItems: "center",
						borderRadius: "10%"
					}}
				>
					<Image
						src="/img/sos-logo.png"
						alt="Salud Online Solidaria"
						preview={false}
					/>

					<Form
						form={form}
						style={{ width: "max(25vw, 300px)" }}
						layout="vertical"
						name="basic"
						initialValues={{ remember: true }}
						onFinish={onFinish}
						onFinishFailed={onFinishFailed}
						autoComplete="off"
					>
						{mode === "register" && (
							<Form.Item
								label="Nombre completo"
								name="name"
								rules={[
									{
										required: true,
										message: "Por favor ingrese su nombre completo"
									}
								]}
							>
								<Input />
							</Form.Item>
						)}
						{mode === "register" && (
							<Form.Item
								label="DNI"
								name="dni"
								rules={[
									{
										required: true,
										message: "Por favor ingrese su número de documento"
									}
								]}
							>
								<Input type="number" />
							</Form.Item>
						)}
						{mode === "register" && (
							<Form.Item
								label="Fecha de nacimiento"
								name="dob"
								rules={[
									{
										required: true,
										message: "Por favor ingrese su fecha de nacimiento"
									}
								]}
							>
								<Input type="date" />
							</Form.Item>
						)}
						{mode === "register" && (
							<Form.Item
								label="Número de teléfono"
								name="phoneNumber"
								rules={[
									{
										required: true,
										message: "Por favor ingrese su número de teléfono"
									}
								]}
							>
								<Input type="number" />
							</Form.Item>
						)}
						<Form.Item
							label="Email"
							name="email"
							rules={[
								{
									required: true,
									message: "Ingrese un email válido",
									pattern: emailRegex
								}
							]}
						>
							<Input />
						</Form.Item>

						<Form.Item
							label="Contraseña"
							name="password"
							rules={[
								{ required: true, message: "Por favor ingrese su contraseña" },
								...(mode === "register"
									? [{ min: 8, message: "La contraseña debe tener al menos 8 caracteres" }]
									: [])
							]}
						>
							<Input.Password />
						</Form.Item>

						{mode === "register" && (
							<Form.Item
								label="Repita su contraseña"
								name="password2"
								dependencies={["password"]}
								rules={[
									{ required: true, message: "Por favor repita su contraseña" },
									({ getFieldValue }) => ({
										validator: (_, value) =>
											!value || getFieldValue("password") === value
												? Promise.resolve()
												: Promise.reject(new Error("Las contraseñas no coinciden"))
									})
								]}
							>
								<Input.Password />
							</Form.Item>
						)}

						<Form.Item>
							<Button
								type="primary"
								shape="round"
								htmlType="submit"
								loading={loading}
								style={{ marginTop: "1em", height: "3em", width: "100%" }}
							>
								{mode === "login" ? "Iniciar sesión" : "Registrarse"}
							</Button>
							<br />
							<br />
							{mode === "login" && (
								<>
									<RouterLink to="/recuperar-contrasena">¿Olvidó su contraseña?</RouterLink>
									<br />
									<br />
									<Text>¿No tiene cuenta? </Text>
									<Link
										onClick={() => {
											setMode("register")
										}}
									>
										Regístrese
									</Link>
								</>
							)}
							{mode === "register" && (
								<>
									<Link
										onClick={() => {
											setMode("login")
										}}
									>
										Volver a iniciar sesión
									</Link>
								</>
							)}
						</Form.Item>
					</Form>
				</div>
			</Layout.Content>
		</>
	)
}
