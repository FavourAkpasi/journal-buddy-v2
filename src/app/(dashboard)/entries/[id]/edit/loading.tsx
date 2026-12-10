import { Skeleton } from "@/components/ui/skeleton"
import { PageSkeleton } from "@/components/page-skeletons"

const EditEntryLoading = () => (
  <PageSkeleton label="editor">
    <div className="mx-auto max-w-3xl space-y-4" aria-hidden="true">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-[400px] w-full" />
      <div className="flex justify-end">
        <Skeleton className="h-10 w-36" />
      </div>
    </div>
  </PageSkeleton>
)

export default EditEntryLoading
