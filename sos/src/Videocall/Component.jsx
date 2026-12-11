import { useEffect, useState } from "react"
import { Jitsi } from "./jitsi"
import { useNavigate, useParams } from "react-router-dom"
import { Loader } from "../components/Loader"
import { ErrorState } from "../components/ErrorState"
import { errorNotification, infoNotification } from "../Notification"
import {
  getAppointmentById,
  changeAppointmentStatusById
} from "../Appointments/Handler"
import { RightPanel } from "./RightPanel"
import "./styles.css"

export const Videocall = () => {
  const navigate = useNavigate()
  const { appointmentId } = useParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState()
  const [appointment, setAppointment] = useState()

  useEffect(() => {
    document.getElementById("main").style.paddingLeft = 0
    document.getElementById("main").style.paddingRight = 0
    document.getElementById("main").style.paddingTop = 0
  }, [])

  useEffect(() => {
    getAppointmentById(appointmentId)
      .then(({ data }) => {
        setAppointment(data)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [appointmentId])

  if (loading) return <Loader />
  if (error || !appointment)
    return (
      <ErrorState
        title="No se pudo abrir la videollamada"
        message={error}
        onRetry={() => navigate(0)}
      />
    )

  const handleMeetingEnd = async () => {
    infoNotification("Videollamada finalizada")
    try {
      await changeAppointmentStatusById(appointment.id, "terminado")
    } catch (e) {
      errorNotification(`No se pudo marcar el turno como terminado: ${e.message}`)
    }
    navigate("/")
  }

  const handleParticipantLeft = async () => {
  }

  // displayName no estaria funcionando
  // password funciona para el paciente SOLO si el medico se metio antes
  const { roomName, displayName, password } = {
    roomName: appointment.id,
    displayName: `Turno con ${appointment.patient.name}`,
    password: appointment.patient.dni
  }

  return (
    <div
      className="videocall-container"
      style={{
        gridTemplateColumns: `75% auto`,
        height: "100%",
        width: "100%"
      }}
    >
      <Jitsi
        containerStyles={{ height: "100%", width: "100%" }}
        roomName={roomName}
        displayName={displayName}
        password={password}
        onMeetingEnd={handleMeetingEnd}
        onParticipantLeft={handleParticipantLeft}
        loadingComponent={<Loader />}
        errorComponent={
          <ErrorState
            title="No se pudo conectar con la videollamada"
            message="Revise su conexión a internet y los permisos de cámara y micrófono."
            onRetry={() => navigate(0)}
          />
        }
      />
      <RightPanel
        patientInfo={appointment.patient}
      />
    </div>
  )
}
