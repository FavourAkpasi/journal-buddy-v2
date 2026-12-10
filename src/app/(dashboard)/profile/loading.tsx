import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { HeaderSkeleton, PageSkeleton } from "@/components/page-skeletons"

const FieldSkeleton = () => (
  <div className="space-y-2">
    <Skeleton className="h-4 w-20" />
    <Skeleton className="h-9 w-full" />
  </div>
)

const ProfileLoading = () => (
  <PageSkeleton label="profile">
    <HeaderSkeleton />
    <div className="grid gap-6 md:grid-cols-2" aria-hidden="true">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton />
          <Skeleton className="h-9 w-32" />
        </CardContent>
      </Card>
      <Card className="self-start">
        <CardHeader>
          <Skeleton className="h-6 w-28" />
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </CardContent>
      </Card>
    </div>
  </PageSkeleton>
)

export default ProfileLoading
