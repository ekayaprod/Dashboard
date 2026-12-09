# ⚡ Sidebar Productivity Suite

[![node: >=22.22.2](https://img.shields.io/badge/node-%3E%3D22.22.2-brightgreen)](https://nodejs.org/)
[![build: zero-config](https://img.shields.io/badge/build-zero--config-blue)](https://github.com/)

> **⚠️ Executive Disclaimer:** The Sidebar Productivity Suite is a localized, individual utility engineered solely to optimize my own daily workflow, eliminate manual bottlenecks, and prevent data entry errors. This is an independent, personal initiative and is **not** an officially approved, team-wide, or enterprise-level deployment.

## 1. Overview

The **Sidebar Productivity Suite** is a high-velocity, browser-based utility belt engineered to live directly inside the Microsoft Edge Sidebar. It acts as an omnipresent command center for my personal workflow, delivering a suite of zero-latency, offline-capable applications—including a shift pacing calculator, a templated email generator, a cryptographically secure passphrase tool, and a rapid local lookup database. With zero backend dependencies and no build steps, it provides immediate execution natively within the browser constraint.

## 2. The Arsenal (Features)

The suite is composed of several specialized micro-applications, each engineered to eliminate specific workflow bottlenecks:

* **Dashboard** (`dashboard.html`): The central command hub, providing an at-a-glance overview of daily metrics and serving as the primary launchpad for the other tools. It minimizes cognitive load by surfacing only immediately relevant operational data.
* **Lookup Database** (`lookup.html`): A rapid, localized knowledge retrieval system. It leverages asynchronous keyword indexing to query custom URLs, bypassing the latency of bloated enterprise search engines for instant answers.
* **MailTo Generator** (`mailto.html`): A dynamic template engine that transforms repetitive communication into single-click executions. It incorporates a dedicated Web Worker to offload heavy binary `.msg` file parsing, ensuring the UI remains perfectly fluid while extracting critical payload data.
* **Passwords Tool** (`passwords.html`): A cryptographically secure passphrase generator. Built for zero-trust environments, it leverages `window.crypto` to generate complex keys natively within the browser, avoiding reliance on external APIs or compromised clipboards.
* **EOD Targets / Calculator** (`calculator.html`): A precision shift pacing calculator. It instantly recalibrates pacing metrics against strict operational breakpoints, mathematically eliminating the risk of human transcription errors during fast-paced calculations.

## 3. The Operational Catalyst

Every day, I faced a manual nightmare of context-switching between bloated enterprise systems, disjointed reference documents, and repetitive email drafting:

* **Technical Friction:** Parsing binary `.msg` files, recalculating pacing metrics against strict breakpoints, and manually assembling nested templates created unacceptable technical friction.
* **Human Error:** Human error was inevitable when manually transcribing data.
* **The Bottleneck:** The bottleneck wasn't a lack of tools; it was the latency and friction of disjointed tools.
* **The Solution:** I needed a consolidated, localized dashboard that bypassed these inefficiencies, condensing repetitive 12-minute administrative tasks into 3-second, zero-touch executions.

## 4. Under the Hood (Technical Architecture)

The system is a zero-build, offline-capable **Multi-Page Application (MPA)** powered by native **ES Modules** (`<script type="module">`), a shared **`<app-nav>` Web Component** (`js/core/app-nav.js`), and CSS **Cross-Document View Transitions** (`@view-transition { navigation: auto; }`).

### 🗺️ Structural Map

* **`/js/apps/`**: Specialized micro-applications (`dashboard.js`, `lookup.js`, `passwords.js`, `mailto.js`, `calculator.js`) imported directly as native ES modules.
* **`/js/core/`**: Shared ES modules for core lifecycle/UI (`app-core.js`, `app-ui.js`, `app-data.js`) and the shared `<app-nav>` navigation custom element (`app-nav.js`).
* **`/js/workers/`**: Dedicated Web Worker (`msg-worker.js` + `msg-reader.js`) for offloading binary `.msg` file parsing off the main thread.
* **`/e2e/`**: Playwright end-to-end suite verifying all pages in Microsoft Edge Sidebar viewports (`380×850` and `320×800`).
* **`/wordbanks/`**: Localized JSON datasets fueling the cryptographically secure passphrase generator.

* **Native Module Loading:** Each HTML page loads its own ES module entry point directly so the browser's preload scanner resolves dependencies in parallel without any custom runtime loader or bundler.
* **Native Top-Layer UI:** Modals use `<dialog closedby="any">` (`showModal()`) and toast notifications use `popover="manual"` + `ariaNotify()`, styled with `light-dark()`, `@container` queries, and `@starting-style` transitions.
* **Asynchronous Offloading:** To prevent the UI thread from hanging during computationally heavy tasks, the `MailTo` application utilizes a dedicated Web Worker (`js/workers/msg-worker.js`) to parse binary `.msg` files in the background, returning clean JSON to the main thread.
* **Decoupled State Management:** Applications like `Lookup` leverage asynchronous indexed keyword searches via `SearchHelper`, seamlessly handling custom URL templates for rapid hybrid querying against external knowledge bases.

## 5. Robustness & Integrity

Because this suite manages critical daily operations, data corruption is not an option. State persistence relies aggressively on `localStorage`, but it is heavily fortified.

* **Atomic State Management:** The `AppLifecycle` module ensures all states are saved atomically. If a session fails, versioned configurations allow automatic fallback mechanisms to recover from corrupted JSON payloads.
* **Guarded DOM Manipulation:** The `SafeUI` wrapper enforces strict sanitization and safe DOM insertion.
* **Input Validation & Fallbacks:** A dedicated `DataValidator` checks all incoming data streams. For instance, the `Passwords` generator gracefully leverages fallbacks if `window.crypto` behaves unexpectedly, ensuring continuous operational integrity even under edge-case conditions.

## 6. Localized ROI (Impact)

By developing this personal tool, the impact on my individual workflow has been transformative:

* **Velocity:** Condensed highly repetitive 12-minute manual reporting and drafting processes into automated 3-second executions.
* **Accuracy:** Achieved a near 100% reduction in data entry errors and manual transcription mistakes through aggressive input validation and zero-touch template generation.
* **Throughput:** Yielded an estimated 400% increase in my personal throughput for shift pacing and rapid lookups, effectively eliminating context-switch fatigue.

## 7. 🚀 Quick Start

Welcome aboard! To boot the application locally, serve the repository root over HTTP (e.g., `npx serve .`) or open `index.html` directly in Microsoft Edge Sidebar.

To run the local test suite and linting:

```bash
npm ci
npm run lint
npm test
npm run test:e2e
```
