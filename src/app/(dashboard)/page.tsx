import { NewEntryForm } from "./new-entry-form"

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">New Entry</h1>
      </div>
      <NewEntryForm />
    </div>
  )
}
