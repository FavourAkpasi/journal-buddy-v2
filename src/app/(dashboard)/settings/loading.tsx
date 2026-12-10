import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { HeaderSkeleton, PageSkeleton } from "@/components/page-skeletons"

const SettingsLoading = () => (
  <PageSkeleton label="settings">
    <HeaderSkeleton />
    <div className="space-y-4" aria-hidden="true">
      <Skeleton className="h-9 w-80" />
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-10 w-28" />
        </CardContent>
      </Card>
    </div>
  </PageSkeleton>
)

export default SettingsLoading
