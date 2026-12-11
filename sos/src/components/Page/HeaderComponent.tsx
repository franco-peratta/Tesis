import { useLocation, useNavigate } from "react-router-dom"
import { Avatar, Layout, Menu, Dropdown, Button, Drawer, MenuProps } from "antd"
import {
  PieChartOutlined,
  UserOutlined,
  MenuOutlined,
  ScheduleOutlined,
  MedicineBoxOutlined
} from "@ant-design/icons"
// import { toAppointments } from "../../Appointments/routes"
// import { toPatients } from "../../Patients/routes"
import useMediaQuery from "../../UI/useMediaQuery"
import { useState } from "react"
import { useAuth } from "../../Auth/useAuth"

const { Header } = Layout

const useMenuItems = (onNavigate?: () => void) => {
  const navigate = useNavigate()
  const { isAdmin } = useAuth()

  const go = (path: string) => () => {
    navigate(path)
    onNavigate && onNavigate()
  }

  const items = [
    {
      label: "Dashboard",
      key: "/dashboard",
      icon: <PieChartOutlined />,
      onClick: go("/dashboard")
    },
    {
      label: "Pacientes",
      key: "/pacientes",
      icon: <UserOutlined />,
      onClick: go("/pacientes")
    },
    {
      label: "Turnos",
      key: "/turnos",
      icon: <ScheduleOutlined />,
      onClick: go("/turnos")
    },
    ...(isAdmin
      ? [
          {
            label: "Médicos",
            key: "/medicos",
            icon: <MedicineBoxOutlined />,
            onClick: go("/medicos")
          }
        ]
      : [])
  ]

  return items
}

const HeaderDesktop = () => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const items = useMenuItems()

  return (
    <Header>
      <div className="header">
        <img
          className="left"
          src="/img/sos-logo.png"
          alt="Salud Online Solidaria"
          onClick={() => navigate("/")}
        />
        <Menu
          className="center"
          theme="dark"
          style={{ display: "flex", justifyContent: "center", width: "100%" }}
          mode="horizontal"
          defaultSelectedKeys={["/"]}
          selectedKeys={[`/${pathname.split("/")[1]}`]}
          items={items.map(({ key, label, onClick, icon }) => ({
            key: key,
            label: label,
            onClick: onClick,
            icon: icon
          }))}
        />
        <div className="right">
          <UserDropdown />
        </div>
      </div>
    </Header>
  )
}

const HeaderMobile = () => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const items = useMenuItems(() => setOpen(false))

  const handleDrawer = () => {
    setOpen(!open)
  }

  return (
    <Header>
      <div className="header--mobile">
        <Button size="large" type="text" onClick={handleDrawer}>
          <MenuOutlined style={{ fontSize: "1.75em", color: "white" }} />
        </Button>
        <img
          className="left"
          src="/img/sos-logo.png"
          alt="Salud Online Solidaria"
          onClick={() => navigate("/")}
        />
        <div className="right">
          <UserDropdown />
        </div>
      </div>
      <Drawer
        title="Menú"
        key="drawer"
        placement="left"
        closable={true}
        onClose={() => setOpen(!open)}
        open={open}
      >
        <Menu
          mode="vertical"
          selectedKeys={[`/${pathname.split("/")[1]}`]}
          items={items}
        />
      </Drawer>
    </Header>
  )
}

const UserDropdown = () => {
  const navigate = useNavigate()
  const { user, signout, isAdmin } = useAuth()

  const options = [
    // El administrador no tiene perfil de médico (datos y horarios).
    ...(isAdmin
      ? []
      : [
          {
            label: "Perfil",
            key: "profile",
            onClick: () => navigate(`/perfil/${user?.id}`),
            icon: <></>
          }
        ]),
    {
      label: "Cerrar Sesión",
      key: "signOut",
      onClick: signout,
      icon: <></>
    }
  ]

  const items: MenuProps["items"] = options.map(
    ({ key, label, onClick, icon }) => ({
      key: key,
      label: label,
      onClick: onClick,
      icon: icon
    })
  )

  return (
    <Dropdown menu={{ items }} trigger={["click"]}>
      <Avatar style={{ cursor: "pointer" }} size={52} icon={<UserOutlined />} />
    </Dropdown>
  )
}

export const HeaderComponent = () => {
  const isDesktop = useMediaQuery("(min-width: 900px)")

  return isDesktop ? <HeaderDesktop /> : <HeaderMobile />
}
