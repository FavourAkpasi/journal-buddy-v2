import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  HeaderSkeleton,
  PageSkeleton,
  TextLinesSkeleton,
} from "@/components/page-skeletons"

// Fallback for any dashboard page without its own loading.tsx.
const DashboardLoading = () => (
  <PageSkeleton label="page">
    <HeaderSkeleton />
    <Card aria-hidden="true">
      <CardHeader>
        <Skeleton className="h-6 w-1/3" />
      </CardHeader>
      <CardContent>
        <TextLinesSkeleton lines={5} />
      </CardContent>
    </Card>
  </PageSkeleton>
)

export default DashboardLoading
