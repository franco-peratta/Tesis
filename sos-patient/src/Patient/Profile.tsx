import { useNavigate } from "react-router-dom"
import { Card, Avatar, Typography, Button, Spin } from "antd"
import { UserOutlined, EditOutlined, LockOutlined } from "@ant-design/icons"
import { useEffect, useState } from "react"
import { ErrorState } from "../components/ErrorState"
import { useAuth } from "../hooks/useAuth"
import { getPatientById } from "./handler"
import { ChangePasswordModal } from "./ChangePasswordModal"
import { formatDob } from "./utils"
import { Patient } from "./model"

const { Title, Paragraph } = Typography

export const Profile = () => {
	const { user } = useAuth()
	const navigate = useNavigate()
	const [patient, setPatient] = useState<Patient | null>(null)
	const [loadError, setLoadError] = useState<string>()
	const [attempt, setAttempt] = useState(0)
	const [passwordOpen, setPasswordOpen] = useState(false)

	useEffect(() => {
		if (user)
			getPatientById(user.id)
				.then(({ data }) => setPatient(data))
				.catch((err) => setLoadError(err.message))
	}, [user, attempt])

	if (loadError)
		return (
			<ErrorState
				title="No se pudo cargar su perfil"
				message={loadError}
				onRetry={() => {
					setLoadError(undefined)
					setAttempt((n) => n + 1)
				}}
			/>
		)
	if (!user || !patient)
		return <Spin size="large" style={{ display: "block", margin: "2em auto" }} />

	return (
		<div
			style={{
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				gap: "2em"
			}}
		>
			<Card
				style={{
					width: "auto",
					borderRadius: "10px",
					boxShadow: "0px 0px 5px rgba(0, 0, 0, 0.2)",
					backgroundColor: "white",
					fontFamily: "Arial, sans-serif",
					fontSize: "20px"
				}}
			>
				<div
					style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						height: "80px",
						backgroundColor: "lightgray",
						borderRadius: "10px 10px 0 0"
					}}
				>
					<Avatar icon={<UserOutlined />} size={64} />
				</div>
				<div style={{ padding: "20px" }}>
					<Paragraph style={{ fontWeight: "bold", fontSize: "2em" }}>
						{patient.name}
					</Paragraph>
					<Paragraph style={{ fontSize: "1em" }}>
						<strong>DNI:</strong> {patient.dni}
					</Paragraph>
					<Paragraph style={{ fontSize: "1em" }}>
						<strong>Email:</strong> {user.email}
					</Paragraph>
					<Paragraph style={{ fontSize: "1em" }}>
						<strong>Teléfono:</strong> {patient.phoneNumber}
					</Paragraph>
					<Paragraph style={{ fontSize: "1em" }}>
						<strong>Fecha de nacimiento:</strong> {formatDob(patient.dob)}
					</Paragraph>
				</div>
			</Card>
			<Button
				style={{ fontSize: "1.5em", width: "auto", height: "auto" }}
				type="primary"
				icon={<EditOutlined />}
				onClick={() => {
					navigate("/profile/edit")
				}}
			>
				Editar
			</Button>
			<Button
				style={{ fontSize: "1.2em", width: "auto", height: "auto" }}
				icon={<LockOutlined />}
				onClick={() => setPasswordOpen(true)}
			>
				Cambiar contraseña
			</Button>
			<ChangePasswordModal
				userId={String(user.id)}
				open={passwordOpen}
				onClose={() => setPasswordOpen(false)}
			/>
		</div>
	)
}
