import { Button } from "antd"
import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { Bubble } from "../components/Bubble"
import { Loader } from "../components/Loader"
import { ErrorState } from "../components/ErrorState"
import { getUserProfileById, updateUserProfile } from "./Handler"
import { HoursOfOperations } from "./HoursOfOperations"
import { ProfileForm } from "./ProfileForm"
import { Provider, Shifts } from "./Model"
import { errorNotification, successNotification } from "../Notification"

export const Profile = () => {
  const { id } = useParams()
  const [user, setUser] = useState<Provider>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()

  const fetchUser = () => {
    if (!id) return

    setLoading(true)
    setError(undefined)

    getUserProfileById(id)
      .then(({ data }) => {
        setUser(data)
      })
      .catch((e) => {
        setError(e.status === 404 ? "Ese médico no existe o fue dado de baja." : e.message)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchUser()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (loading) return <Loader />
  if (error || !id || !user)
    return (
      <Bubble>
        <ErrorState
          title="No se pudo cargar el perfil"
          message={error}
          onRetry={fetchUser}
        />
      </Bubble>
    )

  const handleSave = () => {
    updateUserProfile(id, user)
      .then(() => {
        successNotification("El perfil se guardó correctamente")
        fetchUser() // re-fetch the updated profile
      })
      .catch((e) => {
        errorNotification(`No se pudo guardar el perfil: ${e.message}`)
      })
  }

  const setShifts = (shifts: Shifts) => {
    const newProvider: Provider = { ...user }
    newProvider.shifts = JSON.stringify(shifts)
    setUser(newProvider)
  }

  return (
    <Bubble>
      <ProfileForm user={user} setUser={setUser} />
      <HoursOfOperations user={user} setShifts={setShifts} />

      <Button
        style={{ display: "block", marginLeft: "auto", marginRight: "0" }}
        type="primary"
        onClick={handleSave}
      >
        Guardar
      </Button>
    </Bubble>
  )
}
