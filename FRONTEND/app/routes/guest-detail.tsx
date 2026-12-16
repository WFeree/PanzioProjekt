import { useParams } from "react-router"
import { ResourceDetailPage } from "~/components/resources/resource-detail-page"

export default function GuestDetailPage() {
  const { id = "" } = useParams()
  return <ResourceDetailPage resource="guests" id={id} />
}
