import { useState } from "react"
import { Form, Input, Modal } from "antd"
import { errorNotification, successNotification } from "../Notification"
import { changePassword } from "./Handler"

// Igual que en el registro (MIN_PASSWORD_LENGTH en el backend).
const MIN_PASSWORD_LENGTH = 8

type TForm = {
  currentPassword: string
  newPassword: string
  newPassword2: string
}

type Props = {
  userId: string
  open: boolean
  onClose: () => void
}

export const ChangePasswordModal = ({ userId, open, onClose }: Props) => {
  const [form] = Form.useForm<TForm>()
  const [saving, setSaving] = useState(false)

  const close = () => {
    form.resetFields()
    onClose()
  }

  const onOk = async () => {
    let values: TForm
    try {
      values = await form.validateFields()
    } catch {
      return // El formulario ya marca los campos con problemas.
    }

    setSaving(true)
    try {
      await changePassword(userId, values.currentPassword, values.newPassword)
      successNotification(
        "Contraseña actualizada. La próxima vez ingrese con la contraseña nueva."
      )
      close()
    } catch (e) {
      errorNotification(`No se pudo cambiar la contraseña: ${(e as Error).message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Cambiar contraseña"
      open={open}
      onOk={onOk}
      onCancel={close}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={saving}
      destroyOnClose
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          label="Contraseña actual"
          name="currentPassword"
          rules={[{ required: true, message: "Ingrese su contraseña actual" }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item
          label="Contraseña nueva"
          name="newPassword"
          rules={[
            { required: true, message: "Ingrese la contraseña nueva" },
            {
            	min: MIN_PASSWORD_LENGTH,
            	message: `Debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
            }
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          label="Repita la contraseña nueva"
          name="newPassword2"
          dependencies={["newPassword"]}
          rules={[
            { required: true, message: "Repita la contraseña nueva" },
            ({ getFieldValue }) => ({
            	validator: (_, value) =>
            		!value || getFieldValue("newPassword") === value
            			? Promise.resolve()
            			: Promise.reject(new Error("Las contraseñas no coinciden"))
            })
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
