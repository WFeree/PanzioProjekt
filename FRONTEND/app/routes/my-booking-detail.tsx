import { useParams } from "react-router"
import { ResourceDetailPage } from "~/components/resources/resource-detail-page"

export default function MyBookingDetailPage() {
  const { id = "" } = useParams()
  return <ResourceDetailPage resource="bookings" id={id} ownerView />
}
