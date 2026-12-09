/**
 * <app-nav> - Shared multi-page navigation bar custom element.
 * Renders direct MPA links, highlights the active page, and handles Ctrl+1..5 shortcuts.
 */

const NAV_ITEMS = [
    { key: '1', label: 'Dashboard', href: 'dashboard.html' },
    { key: '2', label: 'Lookup', href: 'lookup.html' },
    { key: '3', label: 'Passwords', href: 'passwords.html' },
    { key: '4', label: 'MailTo', href: 'mailto.html' },
    { key: '5', label: 'Calculator', href: 'calculator.html' },
];

export class AppNav extends HTMLElement {
    #rendered = false;
    #onKeyDown = (e) => {
        if (!e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
        const match = NAV_ITEMS.find(item => item.key === e.key);
        if (!match) return;
        e.preventDefault();
        const current = this.#getCurrentPage();
        if (current !== match.href) {
            window.location.href = match.href;
        }
    };

    #getCurrentPage() {
        const segment = (window.location.pathname.split('/').pop() || 'dashboard.html').toLowerCase();
        return segment === 'index.html' || segment === '' ? 'dashboard.html' : segment;
    }

    connectedCallback() {
        if (!this.#rendered) {
            const current = this.#getCurrentPage();
            const nav = document.createElement('nav');
            nav.className = 'navbar';
            nav.setAttribute('aria-label', 'Primary');

            const list = document.createElement('ul');
            list.className = 'navbar-links';

            for (const item of NAV_ITEMS) {
                const li = document.createElement('li');
                const a = document.createElement('a');
                a.href = item.href;
                a.className = 'nav-link';
                a.textContent = item.label;
                a.title = `${item.label} (Ctrl+${item.key})`;
                if (item.href === current) {
                    a.classList.add('active');
                    a.setAttribute('aria-current', 'page');
                }
                li.appendChild(a);
                list.appendChild(li);
            }

            nav.appendChild(list);
            this.replaceChildren(nav);
            this.#rendered = true;
        }

        document.addEventListener('keydown', this.#onKeyDown);
    }

    disconnectedCallback() {
        document.removeEventListener('keydown', this.#onKeyDown);
    }
}

if (typeof customElements !== 'undefined' && !customElements.get('app-nav')) {
    customElements.define('app-nav', AppNav);
}
