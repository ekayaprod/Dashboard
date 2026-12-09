import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

const html = fs.readFileSync(path.resolve(import.meta.dirname, '../../mailto.html'), 'utf8');

describe('js/apps/mailto.js', () => {
    beforeEach(() => {
        document.body.innerHTML = html;
        window.localStorage.clear();
        vi.resetModules();
        vi.clearAllMocks();
    });

    it('should initialize successfully and generate live mailto links', async () => {
        await import('./mailto.js');
        await new Promise(r => setTimeout(r, 0));

        const to = document.getElementById('result-to');
        const subject = document.getElementById('result-subject');
        to.value = 'ops@example.com';
        subject.value = 'Status';
        to.dispatchEvent(new Event('input'));

        expect(document.getElementById('result-mailto').value).toContain('mailto:');
        expect(document.getElementById('result-mailto').value).toContain('subject=Status');
    });
});
