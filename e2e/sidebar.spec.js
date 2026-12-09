import { test, expect } from '@playwright/test';

const PAGES = [
  { key: 'dashboard', file: 'dashboard.html', title: 'Dashboard', shortcut: '1' },
  { key: 'lookup', file: 'lookup.html', title: 'Lookup', shortcut: '2' },
  { key: 'passwords', file: 'passwords.html', title: 'Passwords', shortcut: '3' },
  { key: 'mailto', file: 'mailto.html', title: 'MailTo Generator', shortcut: '4' },
  { key: 'calculator', file: 'calculator.html', title: 'EOD Targets', shortcut: '5' },
];

function attachErrorCollectors(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      errors.push(`console.${msg.type()}: ${msg.text()}`);
    }
  });
  page.on('requestfailed', (req) => {
    // Ignore navigation aborts triggered by immediate redirects
    if (req.failure()?.errorText === 'net::ERR_ABORTED') return;
    errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText})`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      errors.push(`http ${res.status()}: ${res.url()}`);
    }
  });
  return errors;
}

test.describe('Microsoft Edge Sidebar MPA Suite', () => {
  test('Entry redirect (index.html) and <app-nav> navigate all 5 pages cleanly with zero errors or horizontal overflow', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/index.html');
    await page.waitForURL('**/dashboard.html');
    await page.waitForLoadState('load');

    for (const p of PAGES) {
      if (!page.url().endsWith(`/${p.file}`)) {
        await page.click(`app-nav a.nav-link[href="${p.file}"]`);
        await page.waitForURL(`**/${p.file}`);
        await page.waitForLoadState('load');
      }
      await expect(page.locator('app-nav a.nav-link.active')).toHaveAttribute('aria-current', 'page');
      await expect(page).toHaveTitle(p.title);

      const layout = await page.evaluate(() => {
        const startupErr = document.getElementById('app-startup-error');
        return {
          navDefined: customElements.get('app-nav') !== undefined,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          startupErrorVisible: startupErr ? !startupErr.classList.contains('hidden') : false,
        };
      });

      expect(layout.navDefined, `<app-nav> defined on ${p.key}`).toBe(true);
      expect(layout.overflow, `horizontal overflow on ${p.key}`).toBe(false);
      expect(layout.startupErrorVisible, `startup error on ${p.key}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });

  test('Legacy ?page= deep links and Ctrl+1..5 keyboard shortcuts navigate directly', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/index.html?page=calculator');
    await page.waitForURL('**/calculator.html');
    await page.waitForLoadState('load');
    await expect(page).toHaveTitle('EOD Targets');

    await page.keyboard.press('Control+2');
    await page.waitForURL('**/lookup.html');
    await page.waitForLoadState('load');
    await expect(page).toHaveTitle('Lookup');

    await page.keyboard.press('Control+4');
    await page.waitForURL('**/mailto.html');
    await page.waitForLoadState('load');
    await expect(page).toHaveTitle('MailTo Generator');

    expect(errors).toEqual([]);
  });

  test('Dashboard: create application, persist note, and reload cleanly', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/dashboard.html');
    await expect(page.locator('#add-new-app-btn-menu')).toBeVisible();

    await page.locator('#add-new-app-btn-menu').click();
    await page.locator('#edit-app-name').fill('Edge Portal');
    await page.locator('#edit-app-urls').fill('https://portal.example.com');
    await page.locator('#edit-app-escalation').fill('Escalate to Tier 2');
    await page.locator('#save-changes-btn').click();

    await expect(page.locator('#app-select option', { hasText: 'Edge Portal' })).toHaveCount(1);

    await page.locator('#notepad-editor').fill('Sidebar shift note');
    await page.waitForTimeout(450);

    await page.reload();
    await expect(page.locator('#app-select option', { hasText: 'Edge Portal' })).toHaveCount(1);
    await expect(page.locator('#notepad-editor')).toHaveValue('Sidebar shift note');

    expect(errors).toEqual([]);
  });

  test('Lookup: add local entry, search, filter, and clear without HTML double-escaping', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/lookup.html');

    await page.locator('#btn-edit-mode').click();
    await expect(page.locator('#btn-add-new-entry')).toBeVisible();
    await page.locator('#btn-add-new-entry').click();

    const editForm = page.locator('form.edit-form');
    await expect(editForm).toBeVisible();
    await editForm.locator('input[id^="edit-keyword-"]').fill('R&D VPN');
    await editForm.locator('input[id^="edit-group-"]').fill('Network & Security');
    await editForm.locator('input[id^="edit-path-"]').fill('IT > Remote Access');
    await editForm.locator('button.btn-save').click();

    await page.locator('#btn-edit-mode').click();
    await page.locator('#search-input').fill('R&D');

    await expect(page.locator('#local-results')).toContainText('R&D VPN');
    await expect(page.locator('#btn-clear-search')).toBeVisible();
    await page.locator('#btn-clear-search').click();
    await expect(page.locator('#search-input')).toHaveValue('');

    expect(errors).toEqual([]);
  });

  test('Passwords: loads wordbanks and generates valid passphrases', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/passwords.html');

    await expect(page.locator('#passStructure option')).not.toHaveCount(0);
    await page.locator('#btn-generate').click();

    const items = page.locator('#results-list > li');
    await expect(items).toHaveCount(5);

    const firstPassword = (await items.first().innerText()).trim();
    expect(firstPassword.length).toBeGreaterThanOrEqual(8);

    await page.locator('#btn-quick-generate-temp').click();
    await expect(items).toHaveCount(5);
    const tempPassword = (await items.first().innerText()).trim();
    expect(tempPassword.length).toBeGreaterThanOrEqual(12);

    expect(errors).toEqual([]);
  });

  test('MailTo: generates live mailto link and resets cleanly', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/mailto.html');

    await page.locator('#result-to').fill('ops@example.com');
    await page.locator('#result-cc').fill('lead@example.com');
    await page.locator('#result-subject').fill('Shift Handover');
    await page.locator('#result-body').fill('All systems green.');

    await expect(page.locator('#result-mailto')).toHaveValue(/mailto:ops(%40|@)example\.com/);
    const generated = await page.locator('#result-mailto').inputValue();
    expect(generated).toContain('subject=Shift%20Handover');
    expect(generated).toMatch(/cc=lead(%40|@)example\.com/);
    await expect(page.locator('#result-link')).toHaveAttribute('href', generated);

    await page.locator('#btn-clear-all').click();
    await expect(page.locator('#result-to')).toHaveValue('');
    await expect(page.locator('#result-subject')).toHaveValue('');

    expect(errors).toEqual([]);
  });

  test('Calculator: calculates EOD targets, adds call time via Enter, and resets', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/calculator.html');
    await expect(page.locator('#targets-grid .target-card').first()).toBeVisible();

    await page.locator('#currentCallTime').fill('01:00');
    await page.locator('#currentTickets').fill('12');
    await page.locator('#addCallTime').fill('15');
    await page.locator('#addCallTime').press('Enter');

    await expect(page.locator('#currentCallTime')).toHaveValue('01:15');

    // Schedule starts collapsed cleanly; expand it before clicking Reset Calculator
    await page.locator('#schedule-header').click();
    await expect(page.locator('#schedule-header')).toHaveAttribute('aria-expanded', 'true');
    await page.waitForTimeout(300);
    await page.locator('#btnResetData').click();
    await expect(page.locator('#currentTickets')).toHaveValue('0');

    expect(errors).toEqual([]);
  });

  test('Dark mode applies across MPA pages', async ({ page }) => {
    const errors = attachErrorCollectors(page);
    await page.emulateMedia({ colorScheme: 'dark' });

    await page.goto('/dashboard.html');

    const bgColors = await page.evaluate(() => ({
      bodyBg: getComputedStyle(document.body).backgroundColor,
      notepadBg: getComputedStyle(document.getElementById('notepad-editor')).backgroundColor,
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
    }));

    expect(bgColors.colorScheme).toContain('dark');
    expect(bgColors.bodyBg).toBe('rgb(17, 24, 39)');
    expect(bgColors.notepadBg).not.toBe('rgb(255, 255, 255)');
    expect(errors).toEqual([]);
  });

  test('Modern platform APIs: native <dialog> modal, popover="manual" toast, <app-nav>, and @container queries', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/calculator.html');
    await expect(page.locator('#targets-grid .target-card').first()).toBeVisible();

    const containerType = await page.evaluate(() => getComputedStyle(document.querySelector('.panel')).containerType);
    expect(containerType).toBe('inline-size');

    await page.locator('#btn-settings').click();
    const dialogStateOpen = await page.evaluate(() => {
      const dialog = document.getElementById('modal-overlay');
      return {
        tagName: dialog.tagName,
        open: dialog.open,
        isModal: dialog.matches(':modal'),
        closedBy: dialog.getAttribute('closedby'),
      };
    });
    expect(dialogStateOpen).toEqual({
      tagName: 'DIALOG',
      open: true,
      isModal: true,
      closedBy: 'any',
    });

    await page.keyboard.press('Escape');
    await expect.poll(async () => page.evaluate(() => document.getElementById('modal-overlay').open)).toBe(false);

    await page.locator('#schedule-header').click();
    await expect(page.locator('#btnResetData')).toBeVisible();
    await page.locator('#btnResetData').click();
    const toastState = await page.evaluate(() => {
      const toast = document.getElementById('toast');
      return {
        popoverAttr: toast.getAttribute('popover'),
        popoverOpen: toast.matches(':popover-open'),
        text: toast.textContent,
      };
    });
    expect(toastState.popoverAttr).toBe('manual');
    expect(toastState.popoverOpen).toBe(true);
    expect(toastState.text).toContain('Data reset');

    expect(errors).toEqual([]);
  });

  test('Dashboard: add and delete shortcuts (including legacy numeric IDs) with modal closing and persistence', async ({ page }) => {
    const errors = attachErrorCollectors(page);

    await page.addInitScript(() => {
      if (!localStorage.getItem('dashboard_state_v5')) {
        localStorage.setItem('dashboard_state_v5', JSON.stringify({
          version: '6.3.1',
          apps: [],
          notes: [{ id: 'note-1', title: 'Notes', content: '' }],
          shortcuts: [
            { id: 1710000000001, name: 'Legacy Numeric', url: 'https://legacy.example.com' },
            { name: 'No ID Shortcut', url: 'https://noid.example.com' },
          ],
          ui: { selectedAppId: null },
        }));
      }
    });

    await page.goto('/dashboard.html');
    await expect(page.locator('#shortcuts-container .shortcut-item')).toHaveCount(2);

    // Add a new shortcut via modal and verify modal closes automatically
    await page.locator('#add-shortcut-btn-menu').click();
    await expect(page.locator('#modal-overlay')).toBeVisible();
    await page.locator('#shortcut-name').fill('Q&A Portal');
    await page.locator('#shortcut-url').fill('https://qa.example.com');
    await page.locator('#modal-content button', { hasText: 'Add' }).click();

    await expect.poll(async () => page.evaluate(() => document.getElementById('modal-overlay').open)).toBe(false);
    await expect(page.locator('#shortcuts-container .shortcut-item')).toHaveCount(3);
    await expect(page.locator('#shortcuts-container')).toContainText('Q&A Portal');
    await expect(page.locator('#shortcuts-container')).not.toContainText('Q&amp;A');

    // Delete newly added shortcut, legacy numeric-ID shortcut, and missing-ID shortcut
    await page.locator('#shortcuts-container .shortcut-item', { hasText: 'Q&A Portal' }).locator('.delete-btn').click();
    await expect(page.locator('#shortcuts-container .shortcut-item')).toHaveCount(2);

    await page.locator('#shortcuts-container .shortcut-item', { hasText: 'Legacy Numeric' }).locator('.delete-btn').click();
    await expect(page.locator('#shortcuts-container .shortcut-item')).toHaveCount(1);

    await page.locator('#shortcuts-container .shortcut-item', { hasText: 'No ID Shortcut' }).locator('.delete-btn').click();
    await expect(page.locator('#shortcuts-container .shortcut-item')).toHaveCount(0);

    // Verify deletions persist after reload
    await page.reload();
    await expect(page.locator('#shortcuts-container .shortcut-item')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('Calculator: Schedule dropdown fits cleanly without vertical crushing on a 360x600 laptop Edge Sidebar', async ({ page }) => {
    const errors = attachErrorCollectors(page);
    await page.setViewportSize({ width: 360, height: 600 });

    await page.goto('/calculator.html');
    await expect(page.locator('#targets-grid .target-card').first()).toBeVisible();

    await page.locator('#schedule-header').click();
    await expect(page.locator('#schedule-header')).toHaveAttribute('aria-expanded', 'true');
    await page.waitForTimeout(300);

    const metrics = await page.evaluate(() => {
      const ids = ['shiftStart', 'shiftEnd', 'breakTime', 'btnResetData'];
      const rects = Object.fromEntries(ids.map((id) => {
        const r = document.getElementById(id).getBoundingClientRect();
        return [id, { top: r.top, bottom: r.bottom, height: r.height }];
      }));
      const scheduleAccordion = document.getElementById('schedule-header').closest('.accordion');
      return {
        innerHeight: window.innerHeight,
        accordionCrushed: scheduleAccordion.scrollHeight > scheduleAccordion.clientHeight + 2,
        rects,
      };
    });

    expect(metrics.accordionCrushed).toBe(false);
    for (const key of ['shiftStart', 'shiftEnd', 'breakTime', 'btnResetData']) {
      expect(metrics.rects[key].height, `${key} height`).toBeGreaterThanOrEqual(24);
      expect(metrics.rects[key].bottom, `${key} inside viewport`).toBeLessThanOrEqual(metrics.innerHeight);
    }

    await page.locator('#shiftStart').selectOption('09:00');
    await expect(page.locator('#shiftStart')).toHaveValue('09:00');

    expect(errors).toEqual([]);
  });

  test('Dashboard: notepad fits completely inside a 360x600 Edge Sidebar with 11 shortcuts + selected app + long note without page scrolling', async ({ page }) => {
    const errors = attachErrorCollectors(page);
    await page.setViewportSize({ width: 360, height: 600 });

    await page.addInitScript(() => {
      const shortcuts = Array.from({ length: 11 }, (_, i) => ({
        id: `sc-${i + 1}`,
        name: `Shortcut ${i + 1}`,
        url: `https://example.com/${i + 1}`,
      }));
      const longNote = Array.from({ length: 25 }, (_, i) => `Line ${i + 1}: ticket follow-up note`).join('\n');
      localStorage.setItem('dashboard_state_v5', JSON.stringify({
        version: '6.3.1',
        apps: [{ id: 'app-1', name: 'eCIS', urls: 'https://intraapps.example.com', escalation: 'Line 1\nLine 2\nLine 3' }],
        notes: [{ id: 'note-1', title: 'Notes', content: longNote }],
        shortcuts,
        ui: { selectedAppId: 'app-1', activeNoteId: 'note-1' },
      }));
    });

    await page.goto('/dashboard.html');
    await expect(page.locator('#shortcuts-container .shortcut-item')).toHaveCount(11);
    await expect(page.locator('#notepad-editor')).toBeVisible();

    const layout = await page.evaluate(() => {
      const main = document.querySelector('.main-content');
      const editor = document.getElementById('notepad-editor');
      const rect = editor.getBoundingClientRect();
      return {
        innerHeight: window.innerHeight,
        pageScrollable: main.scrollHeight > main.clientHeight + 1,
        docScrollable: document.documentElement.scrollHeight > window.innerHeight + 1,
        editorTop: rect.top,
        editorBottom: rect.bottom,
        editorHeight: rect.height,
        editorInternallyScrollable: editor.scrollHeight > editor.clientHeight,
      };
    });

    expect(layout.pageScrollable).toBe(false);
    expect(layout.docScrollable).toBe(false);
    expect(layout.editorHeight).toBeGreaterThanOrEqual(90);
    expect(layout.editorBottom).toBeLessThanOrEqual(layout.innerHeight);
    expect(layout.editorInternallyScrollable).toBe(true);

    expect(errors).toEqual([]);
  });
});
