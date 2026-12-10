import type { ComponentType } from "react"
import { describe, expect, it } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import ChatLoading from "../chat/loading"
import DiscussionsLoading from "../discussions/loading"
import EditEntryLoading from "../entries/[id]/edit/loading"
import EntryLoading from "../entries/[id]/loading"
import EntriesLoading from "../entries/loading"
import DashboardLoading from "../loading"
import ProfileLoading from "../profile/loading"
import SettingsLoading from "../settings/loading"

describe("dashboard loading skeletons", () => {
  it.each<[string, ComponentType, string]>([
    ["dashboard", DashboardLoading, "Loading page…"],
    ["entries", EntriesLoading, "Loading entries…"],
    ["entry", EntryLoading, "Loading entry…"],
    ["edit entry", EditEntryLoading, "Loading editor…"],
    ["discussions", DiscussionsLoading, "Loading discussions…"],
    ["profile", ProfileLoading, "Loading profile…"],
    ["chat", ChatLoading, "Loading chat…"],
    ["settings", SettingsLoading, "Loading settings…"],
  ])(
    "%s announces itself once and renders placeholders",
    (_, Loading, label) => {
      const { container } = renderWithProviders(<Loading />)

      expect(screen.getByRole("status")).toHaveTextContent(label)
      expect(
        container.querySelectorAll('[data-slot="skeleton"]').length
      ).toBeGreaterThan(1)
    }
  )
})
