import { useState } from "react"
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom"
import { Alert, Button, Form, Input, Result, Typography } from "antd"
import { LockOutlined, MailOutlined } from "@ant-design/icons"
import { http, errorMessage } from "../http"

const { Title, Paragraph } = Typography

const boxStyle = { maxWidth: 400, margin: "2em auto", padding: "0 1em", textAlign: "left" as const }

/** Pide el mail y manda el enlace para elegir una contraseña nueva. */
export const ForgotPassword = () => {
	const [loading, setLoading] = useState(false)
	const [sentMessage, setSentMessage] = useState<string>()
	const [error, setError] = useState<string>()

	const onFinish = ({ email }: { email: string }) => {
		setLoading(true)
		setError(undefined)
		http("POST", "/auth/forgot-password", { params: { email: email.trim() } })
			.then((res) => setSentMessage(res.message))
			.catch((err) => setError(errorMessage(err)))
			.finally(() => setLoading(false))
	}

	if (sentMessage)
		return (
			<Result
				status="success"
				icon={<MailOutlined />}
				title="Revise su correo"
				subTitle={sentMessage}
				extra={<RouterLink to="/login">Volver a iniciar sesión</RouterLink>}
			/>
		)

	return (
		<div style={boxStyle}>
			<Title level={3}>¿Olvidó su contraseña?</Title>
			<Paragraph type="secondary">
				Escriba el correo con el que se registró y le enviaremos un enlace para elegir una
				contraseña nueva.
			</Paragraph>
			{error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
			<Form layout="vertical" onFinish={onFinish} requiredMark={false}>
				<Form.Item
					label="Email"
					name="email"
					rules={[{ required: true, type: "email", message: "Ingrese un email válido" }]}
				>
					<Input size="large" autoComplete="email" />
				</Form.Item>
				<Button type="primary" htmlType="submit" size="large" block loading={loading}>
					Enviar enlace
				</Button>
			</Form>
			<Paragraph style={{ marginTop: 16, textAlign: "center" }}>
				<RouterLink to="/login">Volver a iniciar sesión</RouterLink>
			</Paragraph>
		</div>
	)
}

/** Pantalla a la que lleva el enlace del mail: elige la contraseña nueva. */
export const ResetPassword = () => {
	const [params] = useSearchParams()
	const token = params.get("token")
	const navigate = useNavigate()
	const [loading, setLoading] = useState(false)
	const [done, setDone] = useState(false)
	const [error, setError] = useState<string>()

	const onFinish = ({ password }: { password: string }) => {
		setLoading(true)
		setError(undefined)
		http("POST", "/auth/reset-password", { params: { token, password } })
			.then(() => setDone(true))
			.catch((err) => setError(errorMessage(err)))
			.finally(() => setLoading(false))
	}

	if (!token)
		return (
			<Result
				status="warning"
				title="El enlace está incompleto"
				subTitle="Abra el enlace tal como llegó en el mail, o pida uno nuevo."
				extra={<RouterLink to="/recuperar-contrasena">Pedir un enlace nuevo</RouterLink>}
			/>
		)

	if (done)
		return (
			<Result
				status="success"
				title="Contraseña actualizada"
				subTitle="Ya puede iniciar sesión con su contraseña nueva."
				extra={
					<Button type="primary" size="large" onClick={() => navigate("/login")}>
						Iniciar sesión
					</Button>
				}
			/>
		)

	return (
		<div style={boxStyle}>
			<Title level={3}>Elija una contraseña nueva</Title>
			{error && (
				<Alert
					type="error"
					showIcon
					message={error}
					description={<RouterLink to="/recuperar-contrasena">Pedir un enlace nuevo</RouterLink>}
					style={{ marginBottom: 16 }}
				/>
			)}
			<Form layout="vertical" onFinish={onFinish} requiredMark={false}>
				<Form.Item
					label="Contraseña nueva"
					name="password"
					rules={[
						{ required: true, message: "Ingrese la contraseña nueva" },
						{ min: 8, message: "La contraseña debe tener al menos 8 caracteres" }
					]}
				>
					<Input.Password size="large" prefix={<LockOutlined />} autoComplete="new-password" />
				</Form.Item>
				<Form.Item
					label="Repita la contraseña"
					name="password2"
					dependencies={["password"]}
					rules={[
						{ required: true, message: "Repita la contraseña" },
						({ getFieldValue }) => ({
							validator: (_, value) =>
								!value || getFieldValue("password") === value
									? Promise.resolve()
									: Promise.reject(new Error("Las contraseñas no coinciden"))
						})
					]}
				>
					<Input.Password size="large" prefix={<LockOutlined />} autoComplete="new-password" />
				</Form.Item>
				<Button type="primary" htmlType="submit" size="large" block loading={loading}>
					Guardar contraseña
				</Button>
			</Form>
		</div>
	)
}
