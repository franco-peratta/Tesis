import { Button, Result } from "antd"

type Props = {
  title?: string
  message?: string
  onRetry?: () => void
}

/** Estado de error de una pantalla que no pudo cargar sus datos. */
export const ErrorState = ({
  title = "No se pudieron cargar los datos",
  message,
  onRetry
}: Props) => (
  <Result
    status="warning"
    title={title}
    subTitle={message}
    extra={
      onRetry && (
        <Button type="primary" onClick={onRetry}>
          Reintentar
        </Button>
      )
    }
  />
)
