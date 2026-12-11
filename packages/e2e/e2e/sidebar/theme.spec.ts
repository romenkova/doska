import { test, expect } from "@playwright/test"

test.describe("theme setting", () => {
  test("pins a theme and persists it across reload", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("html")).toHaveClass("dark")

    await page.getByRole("button", { name: "Settings" }).click()
    const dialog = page.getByRole("dialog")
    await expect(
      dialog.getByRole("button", { name: "System" })
    ).toHaveAttribute("aria-pressed", "true")

    await dialog.getByRole("button", { name: "Light" }).click()
    await expect(page.locator("html")).toHaveClass("light")
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("theme")))
      .toBe("light")

    await page.reload()
    await expect(page.locator("html")).toHaveClass("light")
  })

  test("System follows the OS appearance while the app is open", async ({
    page,
  }) => {
    await page.goto("/")
    await expect(page.locator("html")).toHaveClass("dark")

    await page.emulateMedia({ colorScheme: "light" })
    await expect(page.locator("html")).toHaveClass("light")
  })

  test("a pinned theme ignores OS changes", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Settings" }).click()
    await page.getByRole("dialog").getByRole("button", { name: "Dark" }).click()

    await page.emulateMedia({ colorScheme: "light" })
    await expect(page.locator("html")).toHaveClass("dark")
  })
})
