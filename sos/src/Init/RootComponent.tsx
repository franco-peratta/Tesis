import { BrowserRouter } from "react-router-dom"
import { ConfigProvider } from "antd"
import esES from "antd/lib/locale/es_ES"
import moment from "moment"
import "moment/locale/es"
import { routes } from "../components/routes"
import { AuthProvider } from "../Auth/AuthContext"

import "antd/dist/antd.less"

// Sin esto, antd muestra sus textos en inglés ("Select date", "Today") y el
// calendario arranca la semana en domingo.
moment.locale("es")

export const RootComponent = () => {
  return (
    <ConfigProvider locale={esES}>
      <BrowserRouter>
        <AuthProvider>{routes}</AuthProvider>
      </BrowserRouter>
    </ConfigProvider>
  )
}
