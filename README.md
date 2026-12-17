# Luvelo Patient Care Assistant UI (`dUI`)

A responsive, OutSystems-ready healthcare chatbot UI and clinical component kit matching the **Luvelo Clinical Design System**.

## Files
- `luvelo-chatbot.bundle.js` — Single-file JS library (auto-injects CSS + initializes widget) for OutSystems **Required Scripts**.
- `luvelo-chatbot.css` — Standalone CSS stylesheet.
- `luvelo-chatbot.js` — Standalone JavaScript controller.
- `luvelo-chatbot.html` — Demo page.

## OutSystems Usage
1. Import `luvelo-chatbot.bundle.js` into **Scripts** and add it to your Screen/Web Block **Required Scripts** (or import `luvelo-chatbot.css` + `luvelo-chatbot.js` separately).
2. Place the `.luvelo-widget-container` HTML in your Web Block or HTML Element.
3. Call `window.LuveloChatbot.init()` in `OnReady` if rendered dynamically.

## CopilotKit Agent Activity

The CopilotKit chat shows an expandable **Agent activity** panel for each submitted turn. **Request submitted · Local** marks 0.0 s on the browser's monotonic clock. **Elapsed** measures the full request from submission until the client settles. Each **AG-UI** row shows when the client subscriber received that event, relative to submission. If start and end arrive together at 7.6 s, both rows show 7.6 s. The panel reports observed execution events and uses fixed display labels without exposing payloads.

The subscription handles `RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`, `STEP_STARTED`, `STEP_FINISHED`, `TOOL_CALL_START`, `TOOL_CALL_ARGS`, `TOOL_CALL_END`, `TOOL_CALL_RESULT`, `ACTIVITY_SNAPSHOT`, and `ACTIVITY_DELTA`. The tracker associates runs with the visible user turn and resets when the agent or patient context changes.

### Test locally

- Run `npm run dev` and open the printed Vite URL. Send a message in **Copilot assistant**. Reopen the panel after the request settles. Filter the browser console for `[Luvelo AG-UI]` to inspect event types.
- Add `?activity-demo=1` to the Vite URL and choose **Run demo**, **Simulate error**, or **Cancel**. The delayed SSE fixture runs in the browser without ODC.
- Run `npm run build` before `npm test`. The build writes the O11 embed to `dist/copilotkit.js`. The bundle tests verify that the panel is present and the fixture and console diagnostics are excluded.

### Live backend updates

The ODC adapter must write and flush complete AG-UI event frames as work happens, before the final response, and CopilotKit Cloud must forward them incrementally on the existing run. Start with step events around work the adapter can observe. If the adapter or an intermediary returns the frames in one batch, the UI shows real elapsed time while waiting and records the events when they arrive.
