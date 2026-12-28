import { expect, test } from "@playwright/test";

test.describe("emcore.top portfolio E2E verification", () => {
  test("completes preloader, renders hero identity, and has zero runtime errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Wait for real curtain preloader to finish and unmount
    await expect(page.getByTestId("preloader")).toBeHidden({ timeout: 15000 });

    await expect(
      page.getByRole("heading", { level: 1, name: /Min Khant Kyaw/i }),
    ).toBeVisible();
    await expect(
      page.getByText("DEVELOPER & QA ENGINEER", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Playwright").first()).toBeVisible();

    expect(pageErrors, "Expected zero uncaught runtime errors").toEqual([]);
  });

  test("toggles Night-Water theme and persists preference across reload", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("preloader")).toBeHidden({ timeout: 15000 });

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    const themeButton = page
      .getByRole("button", { name: /Switch to night water mode/i })
      .filter({ visible: true })
      .first();
    await themeButton.click();

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("preloader")).toBeHidden({ timeout: 15000 });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("filters Projects by category cleanly", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("preloader")).toBeHidden({ timeout: 15000 });

    const qaTab = page.getByRole("tab", { name: "QA & Automation" });
    await qaTab.click();
    await expect(qaTab).toHaveAttribute("aria-selected", "true");

    await expect(
      page.getByTestId("project-card-morning-site-integrity"),
    ).toBeVisible();
    await expect(page.getByTestId("project-card-chatesat")).toBeHidden();
  });

  test("interacts with QA Craft pipeline stages and verifies live report link", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("preloader")).toBeHidden({ timeout: 15000 });

    const deployButton = page.getByRole("button", { name: /Deploy/i });
    await deployButton.scrollIntoViewIfNeeded();
    await deployButton.click();

    await expect(page.getByText("STAGE 04 · DEPLOY")).toBeVisible();

    const reportLink = page.getByRole("link", {
      name: /Inspect Live Test Report/i,
    });
    await expect(reportLink).toBeVisible();
    await expect(reportLink).toHaveAttribute(
      "href",
      "https://mkhantk.github.io/emcore/",
    );
  });

  test("verifies key external links, contact email, and responsive nav", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("preloader")).toBeHidden({ timeout: 15000 });

    if (isMobile) {
      const menuBtn = page.getByRole("button", { name: /Open menu/i });
      await expect(menuBtn).toBeVisible();
      await menuBtn.click();
      await expect(
        page.getByRole("navigation", { name: "Mobile" }),
      ).toBeVisible();
      await page.getByRole("button", { name: /Close menu/i }).click();
    }

    await expect(
      page.getByRole("link", { name: /^TAM79$/i }),
    ).toHaveAttribute("href", "https://tam79-myanmar.com");
    await expect(
      page.getByRole("link", { name: /ChateSat/i }),
    ).toHaveAttribute("href", "https://github.com/happer64bit/chate-sat");
    await expect(
      page.getByRole("link", { name: /mkhantk102@gmail\.com/i }),
    ).toHaveAttribute("href", "mailto:mkhantk102@gmail.com");
  });
});
