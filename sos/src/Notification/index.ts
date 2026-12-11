import { notification } from "antd"
import { NotificationPlacement } from "antd/lib/notification"

const PLACEMENT: NotificationPlacement = "topRight"

export const infoNotification = (description: string) => {
  notification.info({
    message: "Atención",
    description,
    placement: PLACEMENT
  })
}

export const successNotification = (description: string) => {
  notification.success({
    message: "Éxito",
    description,
    placement: PLACEMENT
  })
}

export const errorNotification = (description: string) => {
  notification.error({
    message: "Error",
    description,
    placement: PLACEMENT
  })
}
