import React, { useEffect, useState } from "react"
import { Form, Input, Button, DatePicker, Card } from "antd"
import {
	UserOutlined,
	MailOutlined,
	IdcardOutlined,
	PhoneOutlined
} from "@ant-design/icons"
import { useAuth } from "../hooks/useAuth"
import { getPatientById, updatePatient } from "./handler"
import dayjs, { Dayjs } from "dayjs"
import { Patient } from "./model"
import { useNavigate } from "react-router-dom"
import { useNotifications } from "../hooks/useNotifications"

interface ProfileFormData {
	name: string
	email: string
	dni: string
	phoneNumber: string
	dob: Dayjs
}

export const EditProfile = () => {
	const { user } = useAuth()
	const [form] = Form.useForm<ProfileFormData>()
	const [patient, setPatient] = useState<Patient>()
	const [saving, setSaving] = useState(false)
	const [errors, _setErrors] = useState<Record<string, string>>({})
	const navigate = useNavigate()
	const { successNotification, errorNotification } = useNotifications()

	useEffect(() => {
		if (user) {
			getPatientById(user.id).catch((e) => {
				errorNotification("No se pudo cargar su perfil", e.message)
				throw e
			}).then(({ data }) => {
				setPatient(data)
				form.setFieldsValue({
					name: data.name,
					email: user.email,
					dni: data.dni,
					phoneNumber: data.phoneNumber ?? "",
					dob: dayjs(data.dob)
				})
			})
		}
	}, [form, user])

	const handleSubmit = async () => {
		setSaving(true)
		try {
			const values = await form.validateFields()
			const newPatient = {
				...patient,
				...values,
				dob: values.dob.format("YYYY-MM-DD")
			} as Patient
			await updatePatient(newPatient)
			successNotification("Perfil actualizado", "Los cambios se guardaron correctamente")
			navigate("/profile")
		} catch (err) {
			// Si faltan campos, el formulario ya los marca.
			if (err instanceof Error)
				errorNotification("No se pudo actualizar el perfil", err.message)
		} finally {
			setSaving(false)
		}
	}

	return (
		<Card
			style={{
				width: "auto",
				margin: "2em 0",
				boxShadow: "0px 0px 5px rgba(0, 0, 0, 0.2)",
				backgroundColor: "white",
				fontFamily: "Arial, sans-serif",
				fontSize: "20px"
			}}
			title={patient?.name}
		>
			<Form form={form} layout="vertical" onFinish={handleSubmit}>
				<Form.Item
					label="Email"
					name="email"
					rules={[
						{ required: true, message: "Ingrese su email" },
						{ type: "email", message: "Ingrese un email válido" }
					]}
					validateStatus={errors.email ? "error" : undefined}
					help={errors.email}
				>
					<Input
						disabled
						prefix={<MailOutlined />}
						placeholder="Email"
					/>
				</Form.Item>
				<Form.Item
					label="Name"
					name="name"
					rules={[{ required: true, message: "Ingrese su nombre" }]}
					validateStatus={errors.name ? "error" : undefined}
					help={errors.name}
				>
					<Input prefix={<UserOutlined />} placeholder="Nombre y apellido" />
				</Form.Item>

				<Form.Item
					label="DNI"
					name="dni"
					rules={[
						{ required: true, message: "Ingrese su DNI" },
						{ min: 5, message: "Ingrese un DNI válido" }
					]}
					validateStatus={errors.dni ? "error" : undefined}
					help={errors.dni}
				>
					<Input prefix={<IdcardOutlined />} placeholder="DNI" />
				</Form.Item>
				<Form.Item
					label="Número de teléfono"
					name="phoneNumber"
					rules={[
						{ required: false, message: "Ingrese su teléfono" },
						{ min: 5, message: "Ingrese un teléfono válido" }
					]}
					validateStatus={errors.phoneNumber ? "error" : undefined}
					help={errors.phoneNumber}
				>
					<Input
						prefix={<PhoneOutlined />}
						placeholder="Teléfono"
					/>
				</Form.Item>
				<Form.Item
					label="Fecha de nacimiento"
					name="dob"
					rules={[
						{ required: true, message: "Ingrese su fecha de nacimiento" }
					]}
					validateStatus={errors.dob ? "error" : undefined}
					help={errors.dob}
				>
					<DatePicker format="DD/MM/YYYY" />
				</Form.Item>
				<Form.Item>
					<div style={{ display: "flex", gap: "1em" }}>
						<Button
							type="default"
							size="large"
							onClick={() => navigate("/profile")}
						>
							Cancelar
						</Button>
						<Button type="primary" htmlType="submit" size="large" loading={saving}>
							Guardar
						</Button>
					</div>
				</Form.Item>
			</Form>
		</Card>
	)
}
