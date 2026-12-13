import { useState } from "react"
import {
  FileTextOutlined
} from "@ant-design/icons"
import { Space, Typography, Divider, Button, Modal } from "antd"
import moment from "moment"
import { updateEMR } from "../EMR/Handler"
import { Patient } from "../Patient/model"
import { useNavigate } from "react-router-dom"
import { EMR } from "../EMR"
import { errorNotification, successNotification } from "../Notification"

const { Title, Text } = Typography

function calculateAge(dob: string): number {
  const parsedDate = moment(dob, moment.ISO_8601, true)
  if (!parsedDate.isValid()) {
    const commonFormats = [
      "MM-DD-YYYY",
      "MM/DD/YYYY",
      "DD-MM-YYYY",
      "DD/MM/YYYY",
      "YYYY-MM-DD",
      "YYYY/MM/DD",
      "DD MMM YYYY",
      "MMM DD, YYYY"
    ]
    for (const format of commonFormats) {
      const date = moment(dob, format, true)
      if (date.isValid()) {
        return moment().diff(date, "years")
      }
    }
    return -1
  }
  return moment().diff(parsedDate, "years")
}

const formatDob = (dob: string) => {
  const parsed = moment(dob, ["YYYY-MM-DD", "DD/MM/YYYY", moment.ISO_8601], true)
  return parsed.isValid() ? parsed.locale("es").format("LL") : dob
}

type Props = {
  patientInfo: Patient
}

export const RightPanel = ({
  patientInfo,
}: Props) => {
  const [visible, setVisible] = useState(false)
  const navigate = useNavigate()

  const close = () => {
    setVisible(false)
  }

  return (
    <>
      <div
        className="right-panel"
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          padding: 16,
          boxSizing: "border-box",
        }}
      >
        <div
          className="details"
          style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}
        >
          <div>
            <Space direction="vertical">
              <Title className="title" level={3}>{patientInfo.name}</Title>
              <Text type="secondary">{patientInfo.email}</Text>
              <Text className="dob">
                Fecha de nacimiento: {formatDob(patientInfo.dob)} -{" "}
                {calculateAge(patientInfo.dob)} años
              </Text>
            </Space>
            <Divider />
          </div>
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
            <Space direction="vertical" style={{ width: "100%" }}>
              <Button
                type="default"
                size="large"
                block
                onClick={() => setVisible(true)}
              >
                <FileTextOutlined /> <>Historia clínica</>
              </Button>

              <Button
                type="primary"
                size="large"
                block
                onClick={() => {
                  const currentOrigin = window.location.origin
                  const newPath = `/turnos/nuevo?patient=${patientInfo.id}`
                  window.open(new URL(newPath, currentOrigin).toString(), "_blank")
                }}
              >
                <FileTextOutlined />
                Crear turno
              </Button>
            </Space>

            <div style={{ marginTop: "auto", width: "100%" }}>
              <Button
                type="primary"
                danger
                block
                size="large"
                style={{ height: "60px" }}
                onClick={() => navigate(`/pacientes/${patientInfo.id}`)}
              >
                Finalizar Llamada
              </Button>
            </div>
          </div>
        </div>
      </div>
      <EmrModal
        visible={visible}
        patient={patientInfo}
        onOk={close}
        onCancel={close}
      />
    </>
  )
}

type ModalProps = {
  visible: boolean
  patient: Patient
  onOk: () => void
  onCancel: () => void
}

const EmrModal = ({ visible, patient, onOk, onCancel }: ModalProps) => {
  const [emr, setEmrValue] = useState(patient.emr)

  const changeEmr = (newEmr: string) => {
    return updateEMR(patient.id, newEmr)
      .then((res) => {
        // El modal queda montado entre aperturas, asi que hay que reflejar lo
        // guardado en el estado local: de lo contrario, al reabrir el panel se
        // mostraba la version previa de la historia clinica.
        setEmrValue(res.data.emr)
        successNotification("Historia clínica actualizada con éxito")
      })
      .catch((e) => {
        errorNotification(`No se pudo guardar la historia clínica: ${e.message}`)
      })
  }

  const ModalTitle = () => (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <Title level={4} style={{ margin: 0 }}>
        Historia clínica
      </Title>
    </div>
  )

  return (
    <Modal
      title={<ModalTitle />}
      open={visible}
      onOk={onOk}
      onCancel={onCancel}
      width="75%"
    >
      <EMR
        initialMarkdown={emr}
        onSave={(markdown: string) => changeEmr(markdown)}
      />
    </Modal>
  )
}
