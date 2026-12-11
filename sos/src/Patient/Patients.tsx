import { ReactNode, useEffect, useState } from "react"
import { Button, Input, Space, Table, Typography } from "antd"
import { PlusOutlined } from "@ant-design/icons"
import { Bubble } from "../components/Bubble"
import { Patient } from "./model"
import { useNavigate } from "react-router-dom"
import { toPatients, toPatientsCreate } from "./routes"
import { getPatients } from "./Handler"
import { ErrorState } from "../components/ErrorState"

// See EditableTable in https://ant.design/components/table/

const { Search } = Input
const { Title, Link } = Typography

export const Patients = () => {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<Patient[]>()
  const [loadError, setLoadError] = useState<string>()
  const [filter, setFilter] = useState("")
  const [columns, setColumns] = useState<
    {
      key: string
      title: string
      dataIndex: string
      render?: (...args: any) => ReactNode
    }[]
  >()

  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    setLoadError(undefined)
    getPatients()
      .then((res) => setData(res.data))
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  useEffect(() => {
    const columnsSchema = [
      {
        title: "Nombre",
        dataIndex: "name",
        key: "name",
        render: (_: any, record: Patient) => (
          <Link
            onClick={() => {
              navigate(`${toPatients()}/${record.id}`)
            }}
          >
            {record.name}
          </Link>
        )
      },
      {
        key: "dni",
        title: "DNI",
        dataIndex: "dni"
      },
      {
        key: "email",
        title: "Email",
        dataIndex: "email"
      }
    ]
    setColumns(columnsSchema)
  }, [navigate])

  const filteredData = data?.filter((item) =>
    item.name.toLowerCase().includes(filter.toLowerCase())
  )

  if (loadError)
    return (
      <Bubble>
        <ErrorState
          title="No se pudieron cargar los pacientes"
          message={loadError}
          onRetry={load}
        />
      </Bubble>
    )

  return (
    <Bubble>
      <Space size="large" direction="vertical" style={{ width: "100%" }}>
        <div className="flex--space-between">
          <Title>Pacientes de SOS</Title>
          <Button
            onClick={() => {
              navigate(toPatientsCreate())
            }}
            type="default"
            size="large"
          >
            <Space direction="horizontal">
              <PlusOutlined />
              Crear paciente
            </Space>
          </Button>
        </div>

        <Search
          size="large"
          placeholder="Buscar"
          allowClear
          onSearch={setFilter}
        />

        <Table
          key="patients-table"
          rowKey={(row) => row.id}
          dataSource={filteredData}
          columns={columns}
          loading={loading}
          locale={{
            emptyText: filter
              ? `Ningún paciente coincide con "${filter}"`
              : "Todavía no hay pacientes registrados"
          }}
        />
      </Space>
    </Bubble>
  )
}
