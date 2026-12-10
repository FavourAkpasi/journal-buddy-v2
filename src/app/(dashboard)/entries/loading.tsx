import {
  CardGridSkeleton,
  HeaderSkeleton,
  PageSkeleton,
} from "@/components/page-skeletons"

const EntriesLoading = () => (
  <PageSkeleton label="entries">
    <HeaderSkeleton actions={2} />
    <CardGridSkeleton />
  </PageSkeleton>
)

export default EntriesLoading
