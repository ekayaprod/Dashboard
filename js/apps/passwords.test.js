import { screen, fireEvent } from '@testing-library/dom';
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { UIUtils, DOMHelpers, AppLifecycle } from '../core/app-core.js';
import { ListRenderer, QuickListManager, SharedSettingsModal } from '../core/app-ui.js';

describe('js/apps/passwords.js', () => {
    let renderListMock;
    let PasswordLogic;
    let PasswordUI;
    let initializePage;

    const setupMocks = () => {
        document.body.innerHTML = `
            <div id="quick-actions-container"></div>
            <button id="btn-add-quick-copy"></button>
            <button id="btn-add-preset"></button>
            <button id="btn-quick-generate-temp"></button>
            <div id="tab-content-passphrase"></div>
            <input id="passNumWords" value="4" />
            <input id="passSeparator" />
            <label for="seasonal-bank-select">Theme</label><select id="seasonal-bank-select"><option value="standard">Standard</option></select>
            <input id="passNumDigits" value="0" />
            <input id="passNumSymbols" value="0" />
            <select id="passNumPlacement"><option value="end">End</option></select>
            <select id="passSymPlacement"><option value="end">End</option></select>
            <input id="passMinLength" value="10" />
            <input id="passMaxLength" value="20" />
            <input id="passPadToMin" type="checkbox" />
            <select id="passStructure"><option value="-1">Random</option></select>
            <button id="btn-generate" class="btn btn-primary" aria-label="Generate new passwords based on current settings">Generate Passwords</button>
            <div id="results-list"></div>
            <button id="btn-settings"></button>
            <div id="toast"></div>
            <dialog id="modal-overlay"></dialog>
            <div id="modal-content"></div>
            <div class="accordion">
                <button id="custom-gen-header"></button>
                <button id="accordion-toggle" class="btn-icon" title="Toggle settings" tabindex="-1" aria-label="Toggle generator configuration"><span class="accordion-icon">▼</span></button>
                <div id="custom-generator-config"></div>
            </div>
            <div id="active-season-display"></div>
            <span id="seasonal-range-inline"></span>
        `;

        vi.spyOn(AppLifecycle, 'initPage').mockImplementation(async (config) => ({
            elements: DOMHelpers.cacheElements(config.requiredElements).elements,
            state: structuredClone(config.defaultState),
            saveState: vi.fn()
        }));
        vi.spyOn(AppLifecycle, 'showStartupError').mockImplementation(() => {});

        vi.spyOn(UIUtils, 'fetchJSON').mockResolvedValue({ wordBank: { "LongWord": ["test"], "Object": ["obj"] } });
        vi.spyOn(UIUtils, 'getRandomInt').mockImplementation(() => 0);
        vi.spyOn(UIUtils, 'showToast').mockImplementation(() => {});

        renderListMock = vi.spyOn(ListRenderer, 'renderList').mockImplementation(() => {});
        vi.spyOn(QuickListManager, 'init').mockImplementation(() => {});
        vi.spyOn(SharedSettingsModal, 'init').mockImplementation(() => {});

        Object.assign(window, { UIUtils, DOMHelpers, AppLifecycle, ListRenderer, PasswordLogic, PasswordUI, _initPage: initializePage });
    };

    beforeAll(async () => {
        vi.spyOn(AppLifecycle, 'onBootstrap').mockImplementation(() => {});
        const mod = await import('./passwords.js');
        PasswordLogic = mod.PasswordLogic;
        PasswordUI = mod.PasswordUI;
        initializePage = mod.initializePage;
    });

    beforeEach(() => {
        vi.restoreAllMocks();
        setupMocks();
    });

    describe('PasswordLogic', () => {
        it('should be exposed', () => {
            expect(window.PasswordLogic).toBeDefined();
        });

        describe('getCurrentSeason', () => {
            it('should return a valid season', () => {
                const season = window.PasswordLogic.getCurrentSeason();
                expect(['spring', 'summer', 'autumn', 'winter', 'none']).toContain(season);
            });
        });

        describe('getAvailableStructures', () => {
            it('should return structures based on available categories', () => {
                const activeWordBank = { "LongWord": ["word"] };
                const seasonKey = 'standard';
                const structures = window.PasswordLogic.getAvailableStructures(activeWordBank, seasonKey);

                // Standard season has "1" word structure using "LongWord"
                expect(structures["1"]).toBeDefined();
                expect(structures["1"].length).toBeGreaterThan(0);

                // Should not have structures requiring missing categories (e.g. Adjective)
                // "2" word structure requires Adjective/Animal or Color/Object
                // Our mock bank only has LongWord
                expect(structures["2"]).toEqual([]);
            });
        });

        describe('generatePassphrase', () => {
            const context = {
                wordBank: { "LongWord": ["Testing"], "Object": ["Object"] },
                symbolRules: { "end": ["!"] },
                structures: {
                    "1": [{ categories: ["LongWord"] }]
                }
            };

            it('should generate a passphrase', () => {
                const config = {
                    passNumWords: 1,
                    passNumDigits: 0,
                    passNumSymbols: 0,
                    passSeparator: '-',
                    minLength: 5,
                    maxLength: 20
                };
                // Mock getRandomInt to pick first item (index 0)
                window.UIUtils.getRandomInt = () => 0;

                const result = window.PasswordLogic.generatePassphrase(config, context);
                expect(result).toBe("testing");
            });

            it('should handle length constraints', () => {
                const config = {
                    passNumWords: 1,
                    passNumDigits: 0,
                    passNumSymbols: 0,
                    passSeparator: '',
                    minLength: 50, // Impossible
                    maxLength: 60
                };
                const result = window.PasswordLogic.generatePassphrase(config, context);
                // Should retry and fail
                expect(result).toContain("Retry limit hit");
            });

            it('should add digits and symbols', () => {
                const config = {
                    passNumWords: 1,
                    passNumDigits: 2, // 00
                    passNumSymbols: 1, // !
                    passSymPlacement: 'suffix',
                    passSeparator: '',
                    minLength: 5,
                    maxLength: 20
                };
                // Mock random to be consistent
                // Word: Testing (7 chars)
                // Digits: 0, 0
                // Symbols: ! (from symbolRules['end'])
                // Placement: Suffix -> Testing00!

                window.UIUtils.getRandomInt = () => 0;

                const result = window.PasswordLogic.generatePassphrase(config, context);
                // Depending on placement logic (start vs end for digits), might vary.
                // With random=0, passNumPlacement defaults to 'start' or 'end' or random.
                // Logic says: if (C.passNumPlacement === 'start') ... else ... (UIUtils.getRandomInt(2) === 0)
                // If random returns 0, it places at start if random choice.

                // Let's just check it contains the parts
                expect(result).toContain("Testing");
                expect(result).toContain("00");
                expect(result).toContain("!");
            });
        });
    });

    describe('PasswordUI', () => {
        it('should be exposed', () => {
            expect(window.PasswordUI).toBeDefined();
        });

        it('updateStructureOptions should populate select element', () => {
            const domElements = {
                passNumWords: { value: "1" },
                passStructure: document.createElement('select')
            };
            const availableStructures = {
                "1": [{ categories: ["A"], label: "Test" }]
            };

            window.PasswordUI.updateStructureOptions(domElements, availableStructures);

            expect(domElements.passStructure.children.length).toBe(2); // Random + 1 option
            expect(domElements.passStructure.children[1].textContent).toContain("Test");
        });
    });

    describe('Integration', () => {
        it('should initialize correctly', async () => {
            // ⏱️ OVERCLOCK: Time is bent. The 100ms asynchronous delay executes instantly.
            vi.useFakeTimers();
            await window._initPage();
            // Wait for async IIFE
            await vi.advanceTimersByTimeAsync(100);
            expect(renderListMock).toHaveBeenCalled();
            vi.useRealTimers();
        });

        it('should log a warning when localStorage fails during accordion toggle', async () => {
            await window._initPage();

            const warnSpy = vi.spyOn(console, 'warn');
            const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
                throw new Error('QuotaExceeded');
            });

            // Trigger click
            const toggleBtn = screen.getByRole('button', { name: /Toggle generator configuration/i });
            fireEvent.click(toggleBtn);

            expect(setItemSpy).toHaveBeenCalled();
            expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('accordion state'), expect.any(Error));

            warnSpy.mockRestore();
            setItemSpy.mockRestore();
        });

        // 🕵️ INTERROGATE: Concurrency stress and partial degradation
        it('prevents application crash and falls back to base bank when seasonal bank fails during Promise.all concurrent execution', async () => {
            // Mock the select value to "winter" so it attempts to load the seasonal bank
            const seasonSelect = screen.getByRole('combobox', { name: /Theme/i });
            const option = document.createElement('option');
            option.value = 'winter';
            seasonSelect.appendChild(option);
            seasonSelect.value = 'winter';

            const originalFetchJSON = window.UIUtils.fetchJSON;
            const toastSpy = vi.spyOn(window.UIUtils, 'showToast');

            // Force the winter bank fetch to reject, simulating a partial network failure
            window.UIUtils.fetchJSON = vi.fn().mockImplementation((url, options, validator) => {
                if (url.includes('winter')) {
                    return Promise.reject(new Error('Network Timeout'));
                }
                return Promise.resolve({ wordBank: { "LongWord": ["test"], "Object": ["obj"] } });
            });

            // Execute the initial setup which will fire analyzeWordBank
            // ⏱️ OVERCLOCK: Time is bent. The 100ms asynchronous delay executes instantly.
            vi.useFakeTimers();
            await window._initPage();

            // Wait for async promises to settle
            await vi.advanceTimersByTimeAsync(100);

            // Verify that the fallback mechanism handled the error and the application didn't crash
            // UIUtils.showToast should have been called with the error message
            expect(toastSpy).toHaveBeenCalledWith('Unable to load winter wordbank. Using base words only.');

            // Generate button should still work and produce results instead of failing open
            const btnGenerate = screen.getByRole('button', { name: /generate new passwords based on current settings/i });
            expect(btnGenerate).toHaveProperty('disabled', false);

            // Clean up
            window.UIUtils.fetchJSON = originalFetchJSON;
            toastSpy.mockRestore();
            vi.useRealTimers();
        });
    });
});
