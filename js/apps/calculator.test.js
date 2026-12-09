import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

const html = fs.readFileSync(path.resolve(import.meta.dirname, '../../calculator.html'), 'utf8');

describe('js/apps/calculator.js', () => {
    beforeEach(() => {
        document.body.innerHTML = html;
        window.localStorage.clear();
        vi.resetModules();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.clearAllTimers();
    });

    it('should evaluate add call time correctly for typical bounds', async () => {
        await import('./calculator.js');
        await new Promise(r => setTimeout(r, 0));

        const currentCallTime = document.getElementById('currentCallTime');
        const addCallTime = document.getElementById('addCallTime');
        const addCallBtn = document.getElementById('btnAddCallTime');

        currentCallTime.value = '01:00';
        addCallTime.value = '15';
        addCallBtn.click();

        expect(currentCallTime.value).toBe('01:15');
    });

    it('should calculate daily ratings and render target cards', async () => {
        await import('./calculator.js');
        await new Promise(r => setTimeout(r, 0));

        document.getElementById('shiftStart').value = '09:00';
        document.getElementById('shiftEnd').value = '17:00';
        document.getElementById('breakTime').value = '60';
        document.getElementById('currentCallTime').value = '01:00';
        const tickets = document.getElementById('currentTickets');
        tickets.value = '20';
        tickets.dispatchEvent(new Event('input'));

        await new Promise(r => setTimeout(r, 300));

        expect(document.getElementById('totalWorkTimeEOD').textContent).toBeTruthy();
        expect(document.getElementById('baseTargetDisplay').textContent).toBeTruthy();
        expect(document.querySelectorAll('#targets-grid .target-card').length).toBeGreaterThan(0);
    });
});
