import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { CloseOutlined } from "@ant-design/icons"
import { Form, Input, DatePicker, Row, Space, Typography, Button } from "antd"
import moment from "moment"
import type { Moment } from "moment"
import { Bubble } from "../components/Bubble"
import { Loader } from "../components/Loader"
import { ErrorState } from "../components/ErrorState"
import { addPatient, getPatientById, updatePatient } from "./Handler"
import { toPatientDetails, toPatients } from "./routes"
import { errorNotification, successNotification } from "../Notification"

const { Title } = Typography

type TForm = {
  name: string
  dni: string
  email: string
  phoneNumber: string
  dob: Moment
}

/** Las fechas de nacimiento se guardaron en dos formatos: YYYY-MM-DD y DD/MM/YYYY. */
const parseDob = (dob: string) =>
  moment(dob, ["YYYY-MM-DD", "DD/MM/YYYY", moment.ISO_8601], true)

/**
 * Alta de paciente (/pacientes/nuevo) y edición (/pacientes/editar/:id).
 * Al editar no se cambian el email ni la contraseña: son las credenciales con
 * las que el paciente entra a su app.
 */
export const PatientForm = (_props: {}) => {
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(isEdit)
  const [loadError, setLoadError] = useState<string>()

  const [form] = Form.useForm<TForm>()
  const navigate = useNavigate()

  const back = () => navigate(isEdit ? toPatientDetails(id) : toPatients())

  const fetchPatient = () => {
    if (!id) return
    setFetching(true)
    setLoadError(undefined)
    getPatientById(id)
      .then(({ data }) => {
        const dob = parseDob(data.dob)
        form.setFieldsValue({
          name: data.name,
          dni: data.dni,
          email: data.email,
          phoneNumber: data.phoneNumber ?? "",
          dob: dob.isValid() ? dob : undefined
        })
      })
      .catch((e) => {
        setLoadError(e.status === 404 ? "Ese paciente no existe o fue dado de baja." : e.message)
      })
      .finally(() => setFetching(false))
  }

  useEffect(() => {
    fetchPatient()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const submit = async () => {
    let values: TForm
    try {
      values = await form.validateFields()
    } catch {
      return // El formulario ya marca los campos incompletos.
    }

    setLoading(true)
    // Mismo formato que el registro de la app del paciente.
    const dob = values.dob.format("YYYY-MM-DD")
    try {
      if (isEdit) {
        await updatePatient({
          id: Number(id),
          name: values.name,
          dni: values.dni,
          phoneNumber: values.phoneNumber,
          dob
        })
        successNotification("Datos del paciente actualizados")
        navigate(toPatientDetails(id))
      } else {
        await addPatient({ ...values, dob, emr: "" })
        successNotification("Paciente agregado correctamente")
        navigate(toPatients())
      }
    } catch (error: any) {
      errorNotification(
        `${isEdit ? "No se pudieron guardar los cambios" : "No se pudo crear el paciente"}: ${error?.message}`
      )
    } finally {
      setLoading(false)
    }
  }

  if (fetching) return <Loader />
  if (loadError)
    return (
      <Bubble>
        <ErrorState
          title="No se pudo cargar el paciente"
          message={loadError}
          onRetry={fetchPatient}
        />
      </Bubble>
    )

  return (
    <Bubble>
      <div className="flex--space-between">
        <Title>{isEdit ? "Editar paciente" : "Nuevo paciente"}</Title>
        <CloseOutlined style={{ fontSize: "1.5em" }} onClick={back} />
      </div>
      <Form form={form} layout="vertical" name="details" onFinish={() => { }}>
        <Form.Item
          name="name"
          label="Nombre completo"
          rules={[{ required: true, message: "Ingrese el nombre del paciente" }]}
        >
          <Input allowClear size="large" placeholder="Nombre" />
        </Form.Item>
        <Form.Item
          name="dni"
          label="DNI"
          rules={[
            {
              required: true,
              message: "Ingrese el DNI del paciente"
            }
          ]}
        >
          <Input type="number" allowClear size="large" placeholder="DNI" />
        </Form.Item>
        <Form.Item
          name="email"
          label="Correo electrónico"
          extra={isEdit ? "El email es el usuario del paciente y no se puede cambiar desde aquí." : undefined}
          rules={
            isEdit
              ? []
              : [
                  {
                    type: "email",
                    message: "El email no es válido"
                  },
                  {
                    required: true,
                    message: "Ingrese el email del paciente"
                  }
                ]
          }
        >
          <Input allowClear={!isEdit} size="large" placeholder="ejemplo@email.com" disabled={isEdit} />
        </Form.Item>
        <Form.Item
          name="phoneNumber"
          label="Número de teléfono"
          rules={[
            {
              required: true,
              message: "Ingrese el teléfono del paciente"
            }
          ]}
        >
          <Input
            type="number"
            allowClear
            size="large"
            placeholder="Número de teléfono"
          />
        </Form.Item>
        <Row>
          <Space size="large" direction="horizontal">
            <Form.Item
              label="Fecha de nacimiento"
              name="dob"
              rules={[
                {
                  required: true,
                  message: "Fecha no válida"
                }
              ]}
            >
              <DatePicker
                style={{ width: "15em" }}
                placeholder="Fecha de nacimiento"
                allowClear
                size="large"
                format="DD/MM/YYYY"
              />
            </Form.Item>
          </Space>
        </Row>
      </Form>
      <Space>
        {isEdit && (
          <Button size="large" style={{ width: "150px" }} onClick={back} disabled={loading}>
            Cancelar
          </Button>
        )}
        <Button
          size="large"
          style={{ width: "150px" }}
          type="primary"
          onClick={submit}
          loading={loading}
        >
          {isEdit ? "Guardar" : "Finalizar"}
        </Button>
      </Space>
    </Bubble>
  )
}
