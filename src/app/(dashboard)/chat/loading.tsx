import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { PageSkeleton } from "@/components/page-skeletons"

const ChatLoading = () => (
  <PageSkeleton label="chat">
    <div
      className="flex h-[calc(100vh-8rem)] flex-col space-y-4"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-6 w-32" />
      </div>
      <Card className="flex flex-1 flex-col">
        <CardContent className="flex-1 space-y-4 p-4">
          <div className="flex gap-3">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-16 w-2/3" />
          </div>
          <div className="flex justify-end gap-3">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="size-8 rounded-full" />
          </div>
        </CardContent>
        <CardFooter className="gap-2 p-4 pt-0">
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="h-9 w-20" />
        </CardFooter>
      </Card>
    </div>
  </PageSkeleton>
)

export default ChatLoading
