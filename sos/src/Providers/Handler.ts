import { http } from "../http"
import { Provider } from "../Profile/Model"

export type NewProviderDto = {
  name: string
  email: string
  password: string
  phoneNumber?: string
}

export const getProviders = () => http<Provider[]>("GET", "/provider")

export const addProvider = (provider: NewProviderDto) =>
  http<number>("POST", "/provider", { params: provider })

export const deleteProvider = (id: number) =>
  http<number>("DELETE", `/provider/${id}`)
