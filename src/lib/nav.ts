export type NavItem = { url: string; matches?: string[] }

/** Whether `pathname` is on this tab: an exact match for "/", otherwise the
 * tab's route or anything nested under it (e.g. /entries/123/edit). */
export const isNavItemActive = (
  pathname: string,
  item: NavItem
) => {
  if (item.url === "/") return pathname === "/"
  return [item.url, ...(item.matches ?? [])].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )
}
