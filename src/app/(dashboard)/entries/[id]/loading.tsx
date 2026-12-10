import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { PageSkeleton, TextLinesSkeleton } from "@/components/page-skeletons"

const EntryLoading = () => (
  <PageSkeleton label="entry">
    <div className="mx-auto max-w-4xl space-y-6" aria-hidden="true">
      <Skeleton className="h-8 w-36" />
      <div className="flex justify-end gap-2">
        <Skeleton className="size-8" />
        <Skeleton className="size-8" />
        <Skeleton className="size-8" />
      </div>
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-4 w-40" />
        </CardHeader>
        <CardContent className="space-y-6">
          <TextLinesSkeleton lines={4} />
          <TextLinesSkeleton lines={3} />
        </CardContent>
      </Card>
    </div>
  </PageSkeleton>
)

export default EntryLoading
