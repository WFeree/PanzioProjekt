import { useParams } from "react-router"
import { ResourceDetailPage } from "~/components/resources/resource-detail-page"

export default function ReviewDetailPage() {
  const { id = "" } = useParams()
  return <ResourceDetailPage resource="reviews" id={id} />
}
