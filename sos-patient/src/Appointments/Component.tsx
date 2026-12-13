import { useEffect, useMemo, useState } from "react"
import { Alert, Button, Empty, Segmented, Spin, Typography } from "antd"
import { PlusOutlined } from "@ant-design/icons"
import { useNavigate } from "react-router-dom"
import { type Appointment } from "./model"
import { AppointmentCard } from "./AppointmentCard"
import { getAppointmentsByPatientId } from "./handler"
import { useAuth } from "../hooks/useAuth"
import { ErrorState } from "../components/ErrorState"
import { isActive, sortAppointments } from "./utils"

const { Title, Text } = Typography

type Tab = "proximos" | "anteriores"

export const Appointments = () => {
	const { user } = useAuth()
	const navigate = useNavigate()
	const [appointments, setAppointments] = useState<Appointment[]>([])
	const [loading, setLoading] = useState(false)
	const [loadError, setLoadError] = useState<string>()
	const [tab, setTab] = useState<Tab>()

	const load = () => {
		setLoading(true)
		setLoadError(undefined)
		getAppointmentsByPatientId(user.id)
			.then((res) => setAppointments(res.data))
			.catch((e) => setLoadError(e.message))
			.finally(() => setLoading(false))
	}

	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(load, [])

	const sorted = useMemo(() => sortAppointments(appointments), [appointments])
	const upcoming = sorted.filter(isActive)
	const past = sorted.filter((a) => !isActive(a))
	// Sin elección del usuario: los próximos, salvo que solo tenga anteriores.
	const current: Tab = tab ?? (upcoming.length || !past.length ? "proximos" : "anteriores")
	const list = current === "proximos" ? upcoming : past

	if (loading) return <Spin size="large" style={{ display: "block", margin: "2em auto" }} />
	if (loadError)
		return (
			<ErrorState
				title="No se pudieron cargar sus turnos"
				message={loadError}
				onRetry={load}
			/>
		)

	const newAppointmentButton = (
		<Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate("/turnos/nuevo")}>
			Pedir turno
		</Button>
	)

	return (
		<div style={{ maxWidth: 640, margin: "0 auto", padding: "1.5em 0 2em" }}>
			<div
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					gap: 12,
					marginBottom: 16
				}}
			>
				<Title level={2} style={{ margin: 0 }}>
					Mis turnos
				</Title>
				{newAppointmentButton}
			</div>

			<Segmented<Tab>
				block
				size="large"
				value={current}
				onChange={setTab}
				options={[
					{ label: `Próximos (${upcoming.length})`, value: "proximos" },
					{ label: `Anteriores (${past.length})`, value: "anteriores" }
				]}
				style={{ marginBottom: 16 }}
			/>

			{current === "proximos" && upcoming.length > 0 && (
				<Alert
					type="info"
					showIcon
					style={{ marginBottom: 16, textAlign: "left" }}
					message="Para entrar a la consulta, toque «Unirse a la videollamada» el día del turno. Si le pide una contraseña, es su número de DNI."
				/>
			)}

			{list.length ? (
				<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
					{list.map((appointment) => (
						<AppointmentCard
							key={appointment.id}
							appointment={appointment}
							setAppointments={setAppointments}
						/>
					))}
				</div>
			) : (
				<Empty
					style={{ marginTop: 40 }}
					description={
						<Text>
							{current === "proximos"
								? "No tiene turnos próximos."
								: "Todavía no tiene turnos terminados ni cancelados."}
						</Text>
					}
				>
					{current === "proximos" && newAppointmentButton}
				</Empty>
			)}
		</div>
	)
}
