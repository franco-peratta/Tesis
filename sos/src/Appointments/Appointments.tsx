import { useCallback, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { Link } from "react-router-dom"
import {
  Typography,
  Button,
  Space,
  Card,
  Row,
  Tag,
  Col,
  Popconfirm,
  DatePicker,
  Empty,
  Calendar,
  Segmented
} from "antd"
import {
  PlusOutlined,
  PhoneOutlined,
  IdcardOutlined,
  CalendarOutlined,
  FilterOutlined,
  MedicineBoxOutlined,
  CheckOutlined,
  CloseOutlined,
  SwapOutlined
} from "@ant-design/icons"
import moment, { Moment } from "moment"
import "moment/locale/es"
import { Bubble } from "../components/Bubble"
import {
  changeAppointmentStatusById,
  getAppointments,
  getAppointmentsByProviderId
} from "./Handler"
import { ReassignModal } from "./ReassignModal"
import { Loader } from "../components/Loader"
import { errorNotification, infoNotification } from "../Notification"
import { ErrorState } from "../components/ErrorState"
import { Appointment, AppointmentStatus, statusColorMapping } from "./model"
import { useAuth } from "../Auth/useAuth"

const { Title, Text } = Typography

const statusFilterOptions: { value: AppointmentStatus; label: string }[] = [
  { value: "espera", label: "En espera" },
  { value: "en_progreso", label: "En progreso" },
  { value: "terminado", label: "Terminados" },
  { value: "cancelado", label: "Cancelados" }
]
// Por defecto se ven los turnos pendientes, como antes de agregar el filtro.
const defaultStatuses: AppointmentStatus[] = ["espera", "en_progreso"]
const isActive = (status: AppointmentStatus) => defaultStatuses.includes(status)

export const Appointments = () => {
  const navigate = useNavigate()
  const { user, isAdmin } = useAuth()

  const [loading, setLoading] = useState(true)
  const [appointments, setAppointments] = useState<Appointment[]>()
  const [fromDate, setFromDate] = useState<Moment | null>(null)
  const [toDate, setToDate] = useState<Moment | null>(null)
  const [view, setView] = useState<"list" | "calendar">("list")
  const [isSmallScreen, setIsSmallScreen] = useState(false)
  const [reassigning, setReassigning] = useState<Appointment>()
  const [loadError, setLoadError] = useState<string>()
  const [statuses, setStatuses] = useState<AppointmentStatus[]>(defaultStatuses)

  const lastPanelChange = useRef<number>(0);

  useEffect(() => {
    const checkMobile = () => setIsSmallScreen(window.innerWidth <= 1280)
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [setIsSmallScreen])

  // Se traen todos los turnos (el administrador, los de todos los médicos) y
  // el filtro por estado se aplica en la pantalla.
  const reload = useCallback(() => {
    const request = isAdmin ? getAppointments() : getAppointmentsByProviderId(user.id)

    setLoadError(undefined)
    return request
      .then(({ data }) => setAppointments(data))
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false))
  }, [user, isAdmin])

  useEffect(() => {
    reload()
  }, [reload])

  if (loading) return <Loader />
  if (loadError || !appointments)
    return (
      <ErrorState
        title="No se pudieron cargar los turnos"
        message={loadError}
        onRetry={() => {
          setLoading(true)
          reload()
        }}
      />
    )

  const hasDateFilter = view === "list" && (fromDate || toDate)
  const onlyPending =
    statuses.length === defaultStatuses.length && defaultStatuses.every((st) => statuses.includes(st))
  const emptyText = !statuses.length
    ? "Elija al menos un estado para ver turnos"
    : hasDateFilter || !onlyPending
      ? "No hay turnos con los filtros seleccionados"
      : isAdmin
        ? "Ningún médico tiene turnos pendientes"
        : "No tenés turnos pendientes"

  const toggleStatus = (status: AppointmentStatus) =>
    setStatuses((prev) =>
      prev.includes(status) ? prev.filter((st) => st !== status) : [...prev, status]
    )

  const filteredAppointments = appointments
    .filter((app) => {
      if (!statuses.includes(app.status)) return false
      const appDate = moment(app.date)
      if (view === "list" && fromDate && appDate.isBefore(fromDate, "day")) return false
      if (view === "list" && toDate && appDate.isAfter(toDate, "day")) return false
      return true
    })
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))

  const dateCellRender = (value: Moment) => {
    const dailyAppointments = filteredAppointments.filter((app) =>
      moment(app.date).isSame(value, "day")
    )

    return (
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {dailyAppointments.map((app) => (
          <li key={app.id}>
            <Tag color={statusColorMapping[app.status]}>
              {app.patient?.name}
            </Tag>
          </li>
        ))}
      </ul>
    )
  }

  const handlePanelChange = () => {
    lastPanelChange.current = Date.now(); // Store timestamp of panel change
  };

  const handleSelect = (value: moment.Moment) => {
    const now = Date.now();
    // Only log if more than 300ms passed since last panel change
    if (now - lastPanelChange.current > 300) {
      // console.log("Day clicked:", value);
      setFromDate(value.startOf("day"))
      setToDate(value.endOf("day"))
      setView("list")
    }
  };

  return (
    <Bubble>
      <div className="flex--space-between" style={{ marginBottom: 16 }}>
        <Title>{isAdmin ? "Turnos de todos los médicos" : "Turnos"}</Title>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <Segmented
            options={[
              { label: "Lista", value: "list" },
              { label: "Calendario", value: "calendar" },
            ]}
            value={view}
            onChange={(val) => setView(val as "list" | "calendar")}
          />
          <Button
            onClick={() => navigate("/turnos/nuevo")}
            type="default"
            size="large"
          >
            <Space direction="horizontal">
              <PlusOutlined />
              Crear turno
            </Space>
          </Button>
        </div>
      </div>

      <Space style={{ marginBottom: 16 }} wrap>
        <FilterOutlined style={{ marginRight: 4 }} />
        {statusFilterOptions.map(({ value, label }) => (
          <Button
            key={value}
            type={statuses.includes(value) ? "primary" : "default"}
            onClick={() => toggleStatus(value)}
          >
            {label}
          </Button>
        ))}
        <DatePicker
          placeholder="Desde"
          value={fromDate}
          onChange={(date) => setFromDate(date)}
          disabled={view === "calendar"}
        />
        <DatePicker
          placeholder="Hasta"
          value={toDate}
          onChange={(date) => setToDate(date)}
          disabled={view === "calendar"}
        />
        <Button
          onClick={() => {
            setFromDate(null)
            setToDate(null)
            setStatuses(defaultStatuses)
          }}
        >
          Limpiar filtros
        </Button>
      </Space>

      {view === "list" ? (
        filteredAppointments.length ? (
          filteredAppointments.reduce((rows: JSX.Element[], _, index) => {
            if (index % 2 !== 0) return rows
            const chunk = filteredAppointments.slice(index, index + 2)

            rows.push(
              <Row gutter={[16, 16]} style={{ marginBottom: "16px" }} key={index}>
                {chunk.map((app) => (
                  <Col span={12} key={app.id}>
                    <Card
                      style={{
                        borderColor: "#f0f0f0",
                        borderRadius: 10,
                        boxShadow: "rgba(0, 0, 0, 0.05) 0px 4px 12px",
                        padding: "12px",
                      }}
                      bodyStyle={{ padding: "16px" }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div>
                          <div style={{ display: "flex", flexDirection: "row", justifyContent: "space-between" }}>
                            <Title level={3}>
                              <Link to={`/pacientes/${app.patient?.id}`}>
                                {app.patient?.name}
                              </Link>
                            </Title>
                            <Tag
                              color="blue"
                              style={{
                                alignSelf: "flex-start",
                                fontWeight: 500,
                                fontSize: "1.2em",
                                padding: "6px 12px",
                                borderRadius: "6px",
                              }}
                            >
                              <MedicineBoxOutlined style={{ marginRight: 4 }} />
                              {app.provider?.name}
                            </Tag>
                          </div>
                          <Text type="secondary" style={{ fontSize: '18px' }}>
                            <PhoneOutlined style={{ marginRight: 4 }} />
                            {app.patient?.phoneNumber || "Sin teléfono"}
                          </Text>
                          <br />
                          <Text type="secondary" style={{ fontSize: '18px' }}>
                            <IdcardOutlined style={{ marginRight: 4 }} />
                            {app.patient?.dni}
                          </Text>
                          <br />
                          <Text type="secondary" style={{ fontSize: '18px' }}>
                            <CalendarOutlined style={{ marginRight: 4 }} />
                            {moment(`${app.date} ${app.time}`, "YYYY-MM-DD HH:mm").format("D [de] MMMM [de] YYYY [a las] h:mm A")}
                          </Text>
                          <br />
                        </div>

                        <Tag
                          color={statusColorMapping[app.status]}
                          style={{
                            alignSelf: "flex-start",
                            fontWeight: 500,
                            fontSize: "1.2em",
                            padding: "6px 12px",
                            borderRadius: "6px",
                          }}
                        >
                          {app.status.split("_").join(" ").toLocaleUpperCase()}
                        </Tag>

                        {/* Un turno terminado o cancelado ya no admite acciones. */}
                        {isActive(app.status) && (
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "16px", marginTop: "8px" }}>
                          <Popconfirm
                            placement="top"
                            title="¿Está seguro que desea cancelar el turno?"
                            onConfirm={() => {
                              return changeAppointmentStatusById(app.id, "cancelado")
                                .then(() => {
                                  infoNotification("Turno cancelado")
                                  reload()
                                })

                                .catch((e) => errorNotification(`No se pudo cancelar el turno: ${e.message}`))
                            }}
                            okText="Sí"
                            cancelText="No"
                          >
                            <Button type="default" danger icon={<CloseOutlined />}>
                              Cancelar
                            </Button>
                          </Popconfirm>

                          {isAdmin ? (
                            <Button
                              type="primary"
                              icon={<SwapOutlined />}
                              onClick={() => setReassigning(app)}
                            >
                              Reasignar
                            </Button>
                          ) : (
                            <>
                              <Popconfirm
                                placement="top"
                                title="¿Marcar el turno como terminado?"
                                onConfirm={() => {
                                  return changeAppointmentStatusById(app.id, "terminado")
                                    .then(() => {
                                      infoNotification("Turno marcado como finalizado")
                                      reload()
                                    })
    
                                    .catch((e) => errorNotification(`No se pudo finalizar el turno: ${e.message}`))
                                }}
                                okText="Sí"
                                cancelText="No"
                              >
                                <Button type="default" icon={<CheckOutlined />}>
                                  Finalizar
                                </Button>
                              </Popconfirm>
    
                              <Popconfirm
                                placement="top"
                                title="¿Iniciar la videollamada con el paciente?"
                                onConfirm={() => {
                                  infoNotification("Iniciando la llamada…")
                                  return changeAppointmentStatusById(app.id, "en_progreso")
                                    .then(() => navigate(`/videocall/${app.id}`))
                                    .catch((e) => errorNotification(`No se pudo iniciar la llamada: ${e.message}`))
                                }}
                                okText="Sí"
                                cancelText="No"
                              >
                                <Button type="primary" icon={<PhoneOutlined />}>
                                  Iniciar llamada
                                </Button>
                              </Popconfirm>
                                </>
                          )}
                        </div>
                        )}
                      </div>
                    </Card>
                  </Col>
                ))}
              </Row>
            )

            return rows
          }, [])
        ) : (
          <div style={{
            width: '100%',
            height: '300px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Empty description={<Text>{emptyText}</Text>} />
          </div>
        )
      ) : (
        <div style={{ maxWidth: "100%", overflowX: "auto" }}>
          <Calendar
            dateCellRender={dateCellRender}
            fullscreen={!isSmallScreen}
            mode="month"
            disabledDate={(current) => current && current.year() < 2025}
            onSelect={handleSelect}
            onPanelChange={handlePanelChange}
          />
        </div>
      )}
      <ReassignModal
        appointment={reassigning}
        onClose={() => setReassigning(undefined)}
        onSaved={() => {
          setReassigning(undefined)
          reload()
        }}
      />
    </Bubble >
  )
}
