import { test, expect } from '@playwright/test';

/**
 * Happy-path E2E. Requires the dev server + a seeded database (Playwright's
 * webServer starts `pnpm dev`; run `pnpm dev:db:up && pnpm setup` first).
 * Run with: `pnpm test:e2e`  (install browsers once: `npx playwright install chromium`).
 */

test('landing → explore → gig detail shows an order panel', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /actually verified/i })).toBeVisible();

  await page.goto('/explore');
  const firstGig = page.locator('a[href^="/gig/"]').first();
  await expect(firstGig).toBeVisible();
  await firstGig.click();

  await expect(page).toHaveURL(/\/gig\//);
  await expect(page.getByRole('button', { name: /continue/i }).first()).toBeVisible();
});

test('a new buyer can sign up and reach the dashboard', async ({ page }) => {
  const email = `e2e-${Date.now()}@test.dev`;
  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Buyer');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  await expect(page.getByText(/welcome back/i)).toBeVisible();
});

test('a seeded buyer can log in', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('buyer@creatorhub.dev');
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: /^log in$/i }).click();

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
});
