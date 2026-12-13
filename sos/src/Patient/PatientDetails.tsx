import { Dispatch, SetStateAction, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import moment from "moment"
import { Button, Card, Popconfirm, Space, Tabs, Tag, Typography, Empty, Divider } from "antd"
import {
  CloseOutlined,
  PhoneOutlined,
  CheckOutlined,
  PlusOutlined,
  CalendarOutlined,
  IdcardOutlined,
  MailOutlined,
  DeleteOutlined,
  EditOutlined
} from "@ant-design/icons"
import { PatientWithAppointments } from "./model"
import { statusColorMapping } from "../Appointments/model"
import { Bubble } from "../components/Bubble"
import { Loader } from "../components/Loader"
import { ErrorState } from "../components/ErrorState"
import { deletePatient, getPatientByIdWithAppointments } from "./Handler"
import { useAuth } from "../Auth/useAuth"
import { toPatients, toPatientsEdit } from "./routes"
import { errorNotification, successNotification } from "../Notification"
import { updateEMR } from "../EMR/Handler"
import {
  changeAppointmentStatusById,
  deleteAppointment
} from "../Appointments/Handler"
import { EMR } from "../EMR"

import "./styles.less"

const { Title, Text } = Typography
const { TabPane } = Tabs
const { Meta } = Card

export const PatientDetails = () => {
  const { id } = useParams()

  const [patient, setPatient] = useState<PatientWithAppointments>()
  const [loading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string>()

  const navigate = useNavigate()
  const { isAdmin } = useAuth()

  useEffect(() => {
    if (id)
      getPatientByIdWithAppointments(id)
        .then((res) => {
          setPatient(res.data)
        })
        .catch((e) =>
          setLoadError(
            e.status === 404 ? "El paciente no existe o fue dado de baja." : e.message
          )
        )
        .finally(() => setIsLoading(false))
  }, [id])

  if (loading) return <Loader />

  if (!patient) {
    return (
      <Bubble>
        <ErrorState
          title="No se pudo cargar el paciente"
          message={loadError}
          onRetry={() => navigate(0)}
        />
      </Bubble>
    )
  }

  const changeEmr = (emr: string) => {
    return updateEMR(patient.id, emr)
      .then((res) => {
        const newEmr = res.data.emr
        setPatient({ ...patient, emr: newEmr })
        successNotification("Historia clínica actualizada con éxito")
      })
      .catch((e) => {
        errorNotification(`No se pudo guardar la historia clínica: ${e.message}`)
      })
  }

  return (
    <Bubble>
      <div className="flex--space-between">
        <Title>{patient.name}</Title>
        <Space size="large">
          <Button icon={<EditOutlined />} onClick={() => navigate(toPatientsEdit(patient.id))}>
            Editar
          </Button>
          {isAdmin && (
            <Popconfirm
              title="¿Dar de baja al paciente? Se borran su historia clínica y sus turnos, y no se puede deshacer."
              okText="Dar de baja"
              okButtonProps={{ danger: true }}
              cancelText="Cancelar"
              onConfirm={() =>
                deletePatient(patient.id)
                  .then(() => {
                    successNotification(`Se dio de baja a ${patient.name}`)
                    navigate(toPatients())
                  })
                  .catch((e) => errorNotification(e.message))
              }
            >
              <Button danger icon={<DeleteOutlined />}>
                Dar de baja
              </Button>
            </Popconfirm>
          )}
          <CloseOutlined
            style={{ fontSize: "1.5em" }}
            onClick={() => {
              navigate(toPatients())
            }}
          />
        </Space>
      </div>
      <div className="card-container">
        <Tabs defaultActiveKey="1" type="card" size="large">
          <TabPane tab="Detalles" key="1">
            <Details patient={patient} setPatient={setPatient} />
          </TabPane>
          <TabPane tab="Historia clínica" key="2">
            <div className="flex--columns">
              <EMR
                initialMarkdown={patient.emr}
                onSave={(markdown: string) => changeEmr(markdown)}
              />
            </div>
          </TabPane>
        </Tabs>
      </div>
    </Bubble>
  )
}

/** Las fechas de nacimiento se guardaron en dos formatos: YYYY-MM-DD y DD/MM/YYYY. */
const formatDob = (dob: string) => {
  const parsed = moment(dob, ["YYYY-MM-DD", "DD/MM/YYYY", moment.ISO_8601], true)
  return parsed.isValid() ? parsed.locale("es").format("LL") : dob
}

const statusOptions = ["espera", "en_progreso", "terminado", "cancelado"] as const
type StatusType = typeof statusOptions[number]

const Details = ({
  patient,
  setPatient
}: {
  patient: PatientWithAppointments
  setPatient: Dispatch<SetStateAction<PatientWithAppointments | undefined>>
}) => {
  const navigate = useNavigate()
  const { user, isAdmin } = useAuth()
  const [selectedStatuses, setSelectedStatuses] = useState<StatusType[]>([
    "espera",
    "en_progreso"
  ])

  const toggleStatus = (status: StatusType) => {
    setSelectedStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _deleteHandler = async (appointment: any) => {
    const { id } = appointment
    try {
      await deleteAppointment(id)
      const newPatient = { ...patient }
      newPatient.Appointment = patient.Appointment?.filter(
        (app) => app.id !== id
      )
      setPatient(newPatient)
      successNotification("Turno borrado con éxito")
    } catch (e) {
      errorNotification(`No se pudo borrar el turno: ${(e as Error).message}`)
    }
  }

  const appointmentsToShow = patient.Appointment?.filter((app) =>
    selectedStatuses.includes(app.status as StatusType)
  ) ?? []

  return (
    <>
      <div
        className="flex flex-col gap-2 mb-8"
        style={{ fontSize: "1.5em" }}
      >
        <div className="flex items-center gap-2">
          <MailOutlined style={{ marginRight: "0.5em" }} />
          <Text>
            <strong>Email:</strong> {patient.email}
          </Text>
        </div>
        <div className="flex items-center gap-2">
          <IdcardOutlined style={{ marginRight: "0.5em" }} />
          <Text>
            <strong>DNI:</strong> {patient.dni}
          </Text>
        </div>
        <div className="flex items-center gap-2">
          <CalendarOutlined style={{ marginRight: "0.5em" }} />
          <Text>
            <strong>Fecha de nacimiento:</strong> {formatDob(patient.dob)}
          </Text>
        </div>
        <div className="flex items-center gap-2">
          <PhoneOutlined style={{ marginRight: "0.5em" }} />
          <Text>
            <strong>Teléfono:</strong> {patient.phoneNumber || "Sin cargar"}
          </Text>
        </div>
      </div>
      <Divider style={{ margin: '2em 0' }} />
      <div className="flex--space-between">
        <Title>Turnos</Title>
        <Button
          onClick={() => navigate(`/turnos/nuevo?patient=${patient.id}`)}
          type="default"
          size="large"
        >
          <Space direction="horizontal">
            <PlusOutlined />
            Crear turno
          </Space>
        </Button>
      </div>

      {/* Filters */}
      <div style={{ margin: "1em 0", display: "flex", gap: "0.5em" }}>
        {statusOptions.map((status) => (
          <Button
            key={status}
            type={selectedStatuses.includes(status) ? "primary" : "default"}
            onClick={() => toggleStatus(status)}
          >
            {status.split("_").join(" ").toLocaleUpperCase()}
          </Button>
        ))}
      </div>

      {/* Appointments */}
      <div className="row" style={{ display: "flex", gap: "1em", flexWrap: "wrap" }}>
        {appointmentsToShow.length > 0 ? (
          appointmentsToShow.map((app) => {
            const Description = () => (
              <div>
                <Tag style={{ fontSize: "1em" }} color={statusColorMapping[app.status]}>
                  {app.status.split("_").join(" ").toLocaleUpperCase()}
                </Tag>
                <br />
                <br />
                Dr/a: {app.provider?.name}
              </div>
            )

            const actions = []
            // Cada médico opera sus propios turnos; el administrador puede
            // cancelar cualquiera. Los turnos de otros médicos se ven, pero
            // sin acciones (el servidor las rechazaría).
            const isOwn = app.provider?.id === user?.id
            const isActive = app.status !== "cancelado" && app.status !== "terminado"

            if (isActive && (isOwn || isAdmin)) {
              actions.push(<Popconfirm
                placement="top"
                title={"¿Cancelar el turno?"}
                onConfirm={async () => {
                  try {
                    await changeAppointmentStatusById(app.id, "cancelado")
                    navigate(0)
                  } catch (err) {
                    errorNotification(`No se pudo cancelar el turno: ${(err as Error).message}`)
                  }
                }}
                okText="Sí"
                cancelText="No"
              >
                <CloseOutlined key="cancel" />
              </Popconfirm>)
            }

            if (isActive && isOwn) {
              actions.push(<Popconfirm
                placement="top"
                title={"¿Marcar el turno como terminado?"}
                onConfirm={async () => {
                  try {
                    await changeAppointmentStatusById(app.id, "terminado")
                    navigate(0)
                  } catch (err) {
                    errorNotification(`No se pudo finalizar el turno: ${(err as Error).message}`)
                  }
                }}
                okText="Sí"
                cancelText="No"
              >
                <CheckOutlined key="check" />
              </Popconfirm>)
            }

            if (isActive && isOwn) {
              actions.push(<Popconfirm
                placement="top"
                title={"¿Iniciar la videollamada?"}
                onConfirm={() =>
                  changeAppointmentStatusById(app.id, "en_progreso")
                    .then(() => navigate(`/videocall/${app.id}`))
                    .catch((e) => errorNotification(`No se pudo iniciar la llamada: ${e.message}`))
                }
                okText="Sí"
                cancelText="No"
              >
                <PhoneOutlined key="call" />
              </Popconfirm>)
            }

            return (
              <Card key={app.id} style={{ width: 300 }} actions={actions}>
                <Meta
                  title={moment(`${app.date.split("T")[0]} ${app.time}`, "YYYY-MM-DD HH:mm").locale("es").format("D [de] MMMM YYYY, HH:mm")}
                  description={<Description />}
                />
              </Card>
            )
          })
        ) : (
          <div style={{
            width: '100%',
            height: '300px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Empty
              description={
                <Text>
                  {patient.Appointment?.length
                    ? "El paciente no tiene turnos con los estados seleccionados"
                    : "El paciente todavía no tiene turnos"}
                </Text>
              }
            />
          </div>
        )}
      </div>
    </>
  )
}
