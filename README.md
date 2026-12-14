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
