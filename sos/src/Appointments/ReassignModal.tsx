import { useEffect, useState } from "react"
import { DatePicker, Form, Modal, Select, TimePicker } from "antd"
import moment, { Moment } from "moment"
import { Appointment } from "./model"
import { Provider } from "../Profile/Model"
import { getProvidersList, reassignAppointment } from "./Handler"
import { errorNotification, successNotification } from "../Notification"

type Props = {
  appointment?: Appointment
  onClose: () => void
  onSaved: () => void
}

type FormT = { providerId: number; date: Moment; time: Moment }

/** Cambiar médico, fecha u hora de un turno. Solo administrador. */
export const ReassignModal = ({ appointment, onClose, onSaved }: Props) => {
  const [form] = Form.useForm<FormT>()
  const [providers, setProviders] = useState<Provider[]>()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!appointment) return
    getProvidersList()
      .then(({ data }) => setProviders(data))
      .catch(() => errorNotification("No se pudo cargar la lista de médicos"))
  }, [appointment])

  const handleOk = async () => {
    if (!appointment) return
    let values: FormT
    try {
      values = await form.validateFields()
    } catch {
      return // el formulario ya muestra qué campo falta
    }
    const { providerId, date, time } = values
    setSaving(true)
    try {
      await reassignAppointment(appointment.id, {
        providerId,
        date: date.format("YYYY-MM-DD"),
        time: time.format("HH:mm")
      })
      successNotification("Turno reasignado")
      onSaved()
    } catch (e) {
      // El backend avisa si el horario ya está ocupado.
      errorNotification((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title={`Reasignar turno de ${appointment?.patient?.name ?? ""}`}
      open={!!appointment}
      onOk={handleOk}
      okText="Guardar"
      confirmLoading={saving}
      onCancel={onClose}
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        initialValues={
          appointment && {
            providerId: appointment.provider?.id,
            date: moment(appointment.date, "YYYY-MM-DD"),
            time: moment(appointment.time, "HH:mm")
          }
        }
      >
        <Form.Item
          label="Médico"
          name="providerId"
          rules={[{ required: true, message: "Elija un médico" }]}
        >
          <Select
            showSearch
            loading={!providers}
            optionFilterProp="label"
            options={providers?.map((p) => ({ value: p.id, label: p.name }))}
          />
        </Form.Item>
        <Form.Item
          label="Fecha"
          name="date"
          rules={[{ required: true, message: "Elija una fecha" }]}
        >
          <DatePicker
            format="DD/MM/YYYY"
            disabledDate={(d) => d && d < moment().startOf("day")}
          />
        </Form.Item>
        <Form.Item
          label="Hora"
          name="time"
          rules={[{ required: true, message: "Elija una hora" }]}
        >
          <TimePicker format="HH:mm" minuteStep={5} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
