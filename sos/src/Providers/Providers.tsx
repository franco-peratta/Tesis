import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Typography
} from "antd"
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons"
import { Bubble } from "../components/Bubble"
import { Provider } from "../Profile/Model"
import { errorNotification, successNotification } from "../Notification"
import { addProvider, deleteProvider, getProviders, NewProviderDto } from "./Handler"

const { Title, Text } = Typography

const MIN_PASSWORD_LENGTH = 8

/** Alta, edición y baja de médicos voluntarios. Solo administrador. */
export const Providers = () => {
  const [providers, setProviders] = useState<Provider[]>()
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm<NewProviderDto>()

  const fetchProviders = useCallback(() => {
    setLoading(true)
    getProviders()
      .then(({ data }) => setProviders(data))
      .catch(() => errorNotification("No se pudo cargar la lista de médicos"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  const handleCreate = async () => {
    let values: NewProviderDto
    try {
      values = await form.validateFields()
    } catch {
      return // el formulario ya muestra qué campo falta
    }
    setSaving(true)
    try {
      await addProvider(values)
      successNotification(`Se dio de alta a ${values.name}`)
      setCreating(false)
      form.resetFields()
      fetchProviders()
    } catch (e) {
      errorNotification((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (provider: Provider) => {
    deleteProvider(provider.id)
      .then(() => {
        successNotification(`Se dio de baja a ${provider.name}`)
        fetchProviders()
      })
      .catch((e) => errorNotification(e.message))
  }

  const columns = [
    { title: "Nombre", dataIndex: "name", key: "name" },
    { title: "Email", dataIndex: "email", key: "email" },
    {
      title: "Teléfono",
      dataIndex: "phoneNumber",
      key: "phoneNumber",
      render: (phone: string | null) => phone || "—"
    },
    {
      title: "Acciones",
      key: "actions",
      render: (_: unknown, provider: Provider) => (
        <Space>
          <Link to={`/perfil/${provider.id}`}>
            <Button icon={<EditOutlined />}>Datos y horarios</Button>
          </Link>
          <Popconfirm
            title={`¿Dar de baja a ${provider.name}? Se borran también sus turnos.`}
            okText="Dar de baja"
            okButtonProps={{ danger: true }}
            cancelText="Cancelar"
            onConfirm={() => handleDelete(provider)}
          >
            <Button danger icon={<DeleteOutlined />}>
              Dar de baja
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <Bubble>
      <div className="flex--space-between" style={{ marginBottom: 16 }}>
        <Title>Médicos</Title>
        <Button size="large" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
          Nuevo médico
        </Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={providers}
        columns={columns}
        pagination={false}
        scroll={{ x: true }}
      />

      <Modal
        title="Nuevo médico"
        open={creating}
        onOk={handleCreate}
        okText="Dar de alta"
        confirmLoading={saving}
        onCancel={() => setCreating(false)}
        cancelText="Cancelar"
        destroyOnClose
      >
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item
            label="Nombre y apellido"
            name="name"
            rules={[{ required: true, message: "Ingrese el nombre" }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label="Email"
            name="email"
            rules={[{ required: true, type: "email", message: "Ingrese un email válido" }]}
          >
            <Input />
          </Form.Item>
          <Form.Item label="Teléfono" name="phoneNumber">
            <Input />
          </Form.Item>
          <Form.Item
            label="Contraseña inicial"
            name="password"
            rules={[
              {
                required: true,
                min: MIN_PASSWORD_LENGTH,
                message: `Al menos ${MIN_PASSWORD_LENGTH} caracteres`
              }
            ]}
            extra="Compártala con el médico por un canal privado."
          >
            <Input.Password />
          </Form.Item>
          <Text type="secondary">
            El médico arranca sin días de atención: los configura desde su perfil
            (o usted desde "Datos y horarios").
          </Text>
        </Form>
      </Modal>
    </Bubble>
  )
}
