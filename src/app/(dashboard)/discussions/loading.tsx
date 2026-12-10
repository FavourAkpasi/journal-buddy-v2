import {
  CardGridSkeleton,
  HeaderSkeleton,
  PageSkeleton,
} from "@/components/page-skeletons"

const DiscussionsLoading = () => (
  <PageSkeleton label="discussions">
    <HeaderSkeleton actions={2} />
    <CardGridSkeleton lines={2} />
  </PageSkeleton>
)

export default DiscussionsLoading
