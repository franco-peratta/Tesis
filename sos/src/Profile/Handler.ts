import { http } from "../http"
import { Provider } from "./Model"

export const getUserProfileById = async (id: string) => {
  return http<Provider>("GET", `/provider/${id}`)
}

export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
) => {
  return http("PUT", `/user/${userId}/password`, {
    params: { currentPassword, newPassword }
  })
}

export const updateUserProfile = async (id: string, data: Provider) => {
  return http<Provider>("PUT", `/provider/${id}`, { params: data })
}
