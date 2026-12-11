# React + TypeScript + Vite

## SD1–SDM1 customer validation

Open the **SD1–SDM1 validation** tab in the standalone application, select all
applicable SD1 Contract Output and SDM1 Customer Output CSV files, and choose
**Validate**. Files are processed locally in the browser. The filename prefix
identifies each file type and the `YYYY-MM-DD` value in the filename determines
the snapshot date. Customer codes and agreement numbers remain strings, so
leading zeros are retained.

The validator checks Sold-to Party and Joint Customer 1–8 against cumulative
SDM1 `KUNNR` records dated on or before each SD1 snapshot. Later SDM1 records
are reported separately and never change the historical missing result.
Duplicate references are removed using `SD1 date + agreement number + customer
code`. The missing-customer Excel download contains one worksheet; the
date-wise file inventory is available as a separate CSV. Empty and missing
files and row-level input problems are surfaced as incomplete validation
statuses rather than successful zero-result checks.

CSV uploads are limited to 100 MiB per file and 250 MiB combined to bound browser memory usage.
Supported encodings include UTF-8, UTF-16 LE/BE, and Windows-1252 fallback;
comma, semicolon, tab, and pipe delimiters are detected. All required source
columns must be present. Expected headings include `Sales Document`, `Sold-to
Party Code`, `Joint Customer`, `Joint Customer 2 Code` through `Joint Customer
8 Code`, and `KUNNR` (common SAP heading variants are recognized).

The production CopilotKit bundle keeps its existing API. Hosts can mount the
validation interface in a separate container without affecting the chat:

```js
window.CopilotKitEmbed.mountValidation("sd1-sdm1-validation");
// Later, when the host removes the validation panel:
window.CopilotKitEmbed.unmountValidation("sd1-sdm1-validation");
```

In the standalone Vite application, use the workspace tabs to switch between
the existing Copilot assistant and the validation screen.

Automated validation scenarios use synthetic in-memory CSV fixtures and do not
represent real customer data. No real SD1/SDM1 files are included in this
repository.

## CopilotKit Cloud attachments

Chat attachments are read as Base64 in the browser and passed through
CopilotKit's `attachments.onUpload` handler. CopilotKit converts these into
AG-UI multimodal content parts and sends them with the chat request through the
configured CopilotKit Cloud provider. Attachment analysis therefore depends on
the configured Cloud agent and its model's supported file modalities and
formats; this client does not call a separate Luvelo REST or WebSocket service
as a fallback.

Voice transcription is unavailable in this Cloud-only build. The microphone
control reports that limitation; it does not send audio to an external
transcription endpoint.

## Open Generative UI

This application uses **CopilotKit Open Generative UI only** (`openGenerativeUI={{}}` on `CopilotKitProvider`), registering `generateSandboxedUi` and `OpenGenerativeUIActivityRenderer` (`open-generative-ui`). Legacy A2UI and inline OpenUI Lang renderers have been removed.

`CopilotKitEmbed.getOpenUIPrompt()` returns the Open Generative UI routing prompt instructing the agent to use `generateSandboxedUi` for interactive dashboards, cards, charts, and summaries while reserving plain text for general conversation.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## OutSystems embed

Replace the `OpenGuiTest` OnReady JavaScript with
[`outsystems/OpenGuiTest-OnReady.js`](./outsystems/OpenGuiTest-OnReady.js).
It mounts the existing `copilotkit-container` with the fixed CopilotKit Cloud
endpoint and cleans up the React root when OutSystems removes the screen.
Do not pass an `agentUrl`.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
