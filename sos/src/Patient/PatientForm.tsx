import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { CloseOutlined } from "@ant-design/icons"
import { Form, Input, DatePicker, Row, Space, Typography, Button } from "antd"
import { Bubble } from "../components/Bubble"
import { addPatient } from "./Handler"
import { toPatients } from "./routes"
import { errorNotification, successNotification } from "../Notification"
import type { Moment } from "moment"

const { Title } = Typography

type TForm = {
  name: string
  dni: string
  email: string
  phoneNumber: string
  dob: Moment
}

export const PatientForm = (_props: {}) => {
  const [loading, setLoading] = useState(false)

  const [form] = Form.useForm<TForm>()
  const navigate = useNavigate()

  const submit = () => {
    setLoading(true)
    const values = form.getFieldsValue()
    form
      .validateFields()
      .then(async () => {
        try {
          await addPatient({
            ...values,
            // Mismo formato que el registro de la app del paciente.
            dob: values.dob.format("YYYY-MM-DD"),
            emr: ""
          })
          setLoading(false)
          successNotification("Paciente agregado correctamente")
          navigate(toPatients())
        } catch (error: any) {
          errorNotification(`No se pudo crear el paciente: ${error?.message}`)
          setLoading(false)
        }
      })
      .catch(() => {
        // El formulario ya marca los campos incompletos.
        setLoading(false)
      })
  }

  return (
    <Bubble>
      <div className="flex--space-between">
        <Title>Nuevo paciente</Title>
        <CloseOutlined
          style={{ fontSize: "1.5em" }}
          onClick={() => {
            navigate(toPatients())
          }}
        />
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
          label="Correo Electrónico"
          rules={[
            {
              type: "email",
              message: "El email no es válido"
            },
            {
              required: true,
              message: "Ingrese el email del paciente"
            }
          ]}
        >
          <Input allowClear size="large" placeholder="ejemplo@email.com" />
        </Form.Item>
        <Form.Item
          name="phoneNumber"
          label="Número de telefono"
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
      <Button
        size="large"
        style={{ width: "150px" }}
        type="primary"
        onClick={submit}
        loading={loading}
      >
        Finalizar
      </Button>
    </Bubble>
  )
}
