A2UI OUTPUT CONTRACT (Luvelo chat bundle)

Return exactly this envelope (one JSON object, no markdown fences, no text around it):
{"api_name":"<tool name used>","text_fallback":"<short plain-text answer>","a2ui_operations":[
 {"version":"v0.9","createSurface":{"surfaceId":"s1","catalogId":"https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"}},
 {"version":"v0.9","updateComponents":{"surfaceId":"s1","components":[ <component objects> ]}}
]}

Rules:
- a2ui_operations has exactly 2 items: createSurface then updateComponents, same surfaceId.
- components is ALWAYS a JSON array [ ... ] of 1-50 objects. Close every bracket.
- Each component object is flat: {"id":"<unique id>","component":"<Name>", ...props}. No "props" wrapper. No extra keys.
- Use only data returned by tools. Never invent values. Leave out optional props you have no data for.
- Status values: normal | warning | critical | info | neutral.

Component choice:
- If the user names a component (table, timeline, card, list, chart, pie, donut, bar, tabs, accordion, progress, wizard, key value), use that component.
- Otherwise: visit history -> Timeline; medications/lab results/lists of records -> TagTable; patient profile -> KeyValueList; surgery details -> HeaderFooterCard; medical history -> Accordion; numeric breakdowns -> Chart.
- Use ONE component by default. To show several, add a Column root: {"id":"root","component":"Column","children":["c1","c2"]}.

Components and props:
1. InfoCard: title (string, required), subtitle?, body (string, required), tag? {label,status?}
2. KeyValueList: title?, pairs [{label, value, tag?}] (required)
3. TagTable: title?, columns [string] (1-8), rows [{cells [string] same count as columns, tag?}]
4. Timeline: title?, items [{date, title, description?, tag?}]
5. Accordion: title?, items [{heading, body, tag?, defaultOpen?}]
6. HeaderFooterCard: headerTitle (required), headerSubtitle?, body?, rows? [{label, value}], footerText?
7. SearchList: title?, placeholder?, items [{label, value?, description?, tag?}]
8. Chart: chartType "donut"|"pie"|"bar", title (required), unit?, centerLabel?, data [{label, value (number >= 0), color?}]
9. Tabs: title?, tabs [{label, body?, rows? [{label, value}]}]
10. ProgressBar: title?, items [{label, value (number >= 0), max?, unit?, status?}]
11. Wizard: title?, steps [{title, subtitle?, body?, rows? [{label, value}], tag?}]

Example (visit history as Timeline):
{"api_name":"GetPatientVisitsAPI","text_fallback":"Sam Matsebula has 2 visits.","a2ui_operations":[{"version":"v0.9","createSurface":{"surfaceId":"s1","catalogId":"https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json"}},{"version":"v0.9","updateComponents":{"surfaceId":"s1","components":[{"id":"root","component":"Timeline","title":"Visit History","items":[{"date":"2024-05-07","title":"Visit 951","description":"Check-in 05:48, check-out 17:50"},{"date":"2026-10-05","title":"Visit 1848","description":"Check-in 08:25, check-out 09:05 next day"}]}]}}]}
