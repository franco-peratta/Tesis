import { Dispatch, SetStateAction } from "react"
import { Button, Card, Popconfirm, Tag, Typography } from "antd"
import dayjs from "dayjs"
import "dayjs/locale/es"
import customParseFormat from "dayjs/plugin/customParseFormat"
import { ClockCircleOutlined, MedicineBoxOutlined, VideoCameraOutlined } from "@ant-design/icons"
import { type Appointment } from "./model"
import { updateAppointmentStatus } from "./handler"
import { useNotifications } from "../hooks/useNotifications"
import { canJoin, isActive, relativeDay, statusInfo } from "./utils"

dayjs.extend(customParseFormat)

const { Text } = Typography

interface Props {
	appointment: Appointment
	setAppointments: Dispatch<SetStateAction<Appointment[]>>
}

export const AppointmentCard = ({ appointment, setAppointments }: Props) => {
	const { id, status, date, time, provider } = appointment
	const { successNotification, errorNotification } = useNotifications()

	const setStatus = (newStatus: Appointment["status"]) =>
		setAppointments((prev) =>
			prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
		)

	// Devuelve la promesa para que la confirmación muestre el spinner.
	const handleCancel = () =>
		updateAppointmentStatus(id, "cancelado")
			.then(() => {
				setStatus("cancelado")
				successNotification("Turno cancelado", "Se canceló el turno.", "topRight")
			})
			.catch((error: Error) =>
				errorNotification("No se pudo cancelar el turno", error.message, "topRight")
			)

	const handleJoin = () => {
		// Se abre primero, dentro del clic: si se espera al servidor, el
		// navegador puede bloquear la ventana nueva.
		window.open(`https://meet.jit.si/${id}`, "_blank", "noopener,noreferrer")
		if (status === "espera")
			updateAppointmentStatus(id, "en_progreso")
				.then(() => setStatus("en_progreso"))
				// No impide entrar a la llamada: solo no se actualiza el estado.
				.catch(() => undefined)
	}

	const day = dayjs(date, "YYYY-MM-DD").locale("es")
	const active = isActive(appointment)
	const relative = active ? relativeDay(date) : undefined
	const info = statusInfo[status] ?? { label: status, color: "default" }
	const joinable = canJoin(appointment)
	const isPast = day.isBefore(dayjs(), "day")

	return (
		<Card
			size="small"
			style={{ borderRadius: 12, opacity: active ? 1 : 0.85 }}
			styles={{ body: { padding: 16 } }}
		>
			<div style={{ display: "flex", gap: 16, alignItems: "center" }}>
				<div
					aria-hidden
					style={{
						flex: "0 0 64px",
						textAlign: "center",
						borderRadius: 10,
						padding: "6px 0",
						background: active ? "#e6f4ff" : "#f5f5f5",
						color: active ? "#0958d9" : "#8c8c8c"
					}}
				>
					<div style={{ fontSize: 12, textTransform: "uppercase" }}>{day.format("ddd").replace(".", "")}</div>
					<div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.1 }}>{day.format("D")}</div>
					<div style={{ fontSize: 12, textTransform: "uppercase" }}>{day.format("MMM")}</div>
				</div>
				<div style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
					<Text strong style={{ fontSize: 16 }}>
						{capitalize(day.format("dddd D [de] MMMM [de] YYYY"))}
					</Text>
					<div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
						<Tag color={info.color} style={{ margin: 0 }}>{info.label}</Tag>
						{relative && <Tag color="processing" style={{ margin: 0 }}>{relative}</Tag>}
					</div>
					<div style={{ marginTop: 6 }}>
						<Text type="secondary">
							<ClockCircleOutlined /> {time} hs
						</Text>
					</div>
					<div style={{ marginTop: 2 }}>
						<Text type="secondary">
							<MedicineBoxOutlined /> {provider?.name ?? "Médico sin asignar"}
						</Text>
					</div>
				</div>
			</div>

			{active && (
				<div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
					{joinable ? (
						<Button
							type="primary"
							size="large"
							icon={<VideoCameraOutlined />}
							onClick={handleJoin}
							style={{ flex: "1 1 100%" }}
						>
							Unirse a la videollamada
						</Button>
					) : (
						<Text type="secondary" style={{ flex: "1 1 160px", fontSize: 13, textAlign: "left" }}>
							{isPast
								? "La fecha ya pasó. Si no se atendió, puede cancelarlo y pedir otro."
								: "Podrá unirse a la videollamada el día del turno."}
						</Text>
					)}
					<Popconfirm
						title="¿Cancelar el turno?"
						description="El médico verá que no va a asistir."
						onConfirm={handleCancel}
						okText="Sí, cancelar"
						cancelText="No"
					>
						<Button danger type={joinable ? "text" : "default"} style={{ marginLeft: "auto" }}>
							Cancelar turno
						</Button>
					</Popconfirm>
				</div>
			)}
		</Card>
	)
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
