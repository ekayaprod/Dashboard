import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

const html = fs.readFileSync(path.resolve(import.meta.dirname, '../../dashboard.html'), 'utf8');

describe('js/apps/dashboard.js', () => {
    beforeEach(() => {
        document.body.innerHTML = html;
        window.localStorage.clear();
        vi.resetModules();
        vi.clearAllMocks();
    });

    it('should initialize successfully with real core modules', async () => {
        await import('./dashboard.js');
        await new Promise(r => setTimeout(r, 0));

        expect(document.getElementById('app-select')).not.toBeNull();
        expect(document.getElementById('add-new-app-btn-menu').innerHTML).toContain('App');
        expect(document.getElementById('notepad-editor')).not.toBeNull();
    });
});
