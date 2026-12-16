import { useParams } from "react-router"
import { ResourceDetailPage } from "~/components/resources/resource-detail-page"

export default function RoomTypeDetailPage() {
  const { id = "" } = useParams()
  return <ResourceDetailPage resource="room-types" id={id} />
}
