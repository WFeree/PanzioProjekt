import { useParams } from "react-router"
import { ResourceDetailPage } from "~/components/resources/resource-detail-page"

export default function RoomDetailPage() {
  const { id = "" } = useParams()
  return <ResourceDetailPage resource="rooms" id={id} />
}
