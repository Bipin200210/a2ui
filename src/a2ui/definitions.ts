import { z } from "zod3";
import type { CatalogDefinitions } from "@copilotkit/a2ui-renderer";

/**
 * Luvelo A2UI component contract: names, prop schemas and descriptions the agent sees
 * (sent as context by `<CopilotKitProvider a2ui={{ includeSchema: true }} />`).
 */

const tag = z.object({
    label: z.string(),
    variant: z
        .enum(["success", "info", "warning", "danger", "neutral"])
        .optional()
        .describe("Tag color: success=green, info=blue, warning=amber, danger=red, neutral=grey"),
});

const row = z.object({ label: z.string(), value: z.string() });

const slice = z.object({
    label: z.string(),
    value: z.number(),
    color: z.string().optional().describe("Optional hex color, e.g. #2563EB"),
});

const point = z.object({
    label: z.string().describe("X-axis label, e.g. a month or date"),
    value: z.number(),
});

export const luveloA2uiDefinitions = {
    Column: {
        description: "Layout only: stacks several components vertically. Use as the root when showing more than one component.",
        props: z.object({
            children: z.array(z.string()).describe("Ids of the child components, in order"),
        }),
    },
    Card: {
        description: "General information card: title, optional subtitle, tag, body text, label/value rows and footer. For a patient or person, set avatar to show a round avatar beside the title.",
        props: z.object({
            title: z.string(),
            avatar: z.string().optional().describe("Photo URL (https:// or data:image), or \"initials\" to show the title's initials, or the person's name to show its initials. Use for patient or person cards."),
            subtitle: z.string().optional(),
            tag: tag.optional(),
            body: z.string().optional(),
            rows: z.array(row).optional().describe("Label/value pairs shown as a list"),
            footer: z.string().optional(),
        }),
    },
    Accordion: {
        description: "Collapsible sections. Use for grouped details, FAQs, or long content split by topic.",
        props: z.object({
            title: z.string().optional(),
            items: z.array(
                z.object({
                    heading: z.string(),
                    body: z.string().optional(),
                    rows: z.array(row).optional(),
                    child: z.string().optional().describe("Id of another component (table, chart, list) to show inside this section"),
                    tag: tag.optional(),
                    defaultOpen: z.boolean().optional(),
                })
            ),
        }),
    },
    ProgressCircle: {
        description: "CIRCLE / RING shape (not a bar). One round ring with the percentage in its center. Use ONLY when the user asks for a progress circle, ring, gauge or radial progress, or for ONE headline score. Never for several values; use ProgressBar for those.",
        props: z.object({
            title: z.string().optional(),
            value: z.number().describe("Current value"),
            max: z.number().optional().describe("Maximum value, default 100"),
            caption: z.string().optional(),
        }),
    },
    Timeline: {
        description: "Vertical timeline of dated events, newest first unless order matters. Use for history, activity or events over time.",
        props: z.object({
            title: z.string().optional(),
            items: z.array(
                z.object({
                    date: z.string(),
                    title: z.string(),
                    description: z.string().optional(),
                    tag: tag.optional(),
                })
            ),
        }),
    },
    PieChart: {
        description: "Pie chart showing how a whole splits into parts (shares, distribution). 2-8 slices.",
        props: z.object({
            title: z.string().optional(),
            unit: z.string().optional(),
            data: z.array(slice).describe("2-8 slices, values >= 0"),
        }),
    },
    DonutChart: {
        description: "Donut chart: parts of a whole with a total (or centerLabel) in the middle. 2-8 slices.",
        props: z.object({
            title: z.string().optional(),
            unit: z.string().optional(),
            centerLabel: z.string().optional().describe("Text in the middle; defaults to the total"),
            data: z.array(slice).describe("2-8 slices, values >= 0"),
        }),
    },
    BarChart: {
        description: "Vertical bar chart comparing values across categories.",
        props: z.object({
            title: z.string().optional(),
            unit: z.string().optional(),
            data: z.array(slice).describe("1-12 bars, values >= 0"),
        }),
    },
    ColumnChart: {
        description: "Column chart: vertical columns comparing values across categories or periods (e.g. monthly counts). Use when the user asks for a column chart.",
        props: z.object({
            title: z.string().optional(),
            unit: z.string().optional(),
            data: z.array(slice).describe("1-12 columns, values >= 0"),
        }),
    },
    LineChart: {
        description: "Line graph of a value changing over time or ordered categories (trends).",
        props: z.object({
            title: z.string().optional(),
            unit: z.string().optional(),
            data: z.array(point).describe("2-24 points in order"),
        }),
    },
    AreaChart: {
        description: "Area chart: a line graph with the area under it filled. Use for volumes or totals over time.",
        props: z.object({
            title: z.string().optional(),
            unit: z.string().optional(),
            data: z.array(point).describe("2-24 points in order"),
        }),
    },
    DataTable: {
        description: "Table of records with columns. A column named Status (or any cell given a tag) is shown as a colored badge. Click a header to sort.",
        props: z.object({
            title: z.string().optional(),
            columns: z.array(z.string()).describe("1-8 column headings"),
            rows: z.array(
                z.object({
                    cells: z.array(z.string()).describe("Same count and order as columns"),
                    tag: tag.optional().describe("Optional badge shown in the last column instead of its text"),
                })
            ),
            showIndex: z.boolean().optional().describe("Show a # row-number column"),
        }),
    },
    SearchTable: {
        description: "Table of records with a search box that filters rows as the user types, plus sortable headers. Use when the user asks for a search table / searchable table, or for long tables.",
        props: z.object({
            title: z.string().optional(),
            placeholder: z.string().optional().describe("Search box hint, e.g. Search visits..."),
            columns: z.array(z.string()).describe("1-8 column headings"),
            rows: z.array(
                z.object({
                    cells: z.array(z.string()).describe("Same count and order as columns"),
                    tag: tag.optional().describe("Optional badge shown in the last column instead of its text"),
                })
            ),
            showIndex: z.boolean().optional().describe("Show a # row-number column"),
        }),
    },
    List: {
        description: "Normal list of records: each row has a bold title, optional subtitle and optional right-side meta text or tag. No icons, no expand. Use when the user asks for a list.",
        props: z.object({
            title: z.string().optional(),
            items: z.array(
                z.object({
                    title: z.string(),
                    subtitle: z.string().optional(),
                    meta: z.string().optional().describe("Short right-aligned text, e.g. a date"),
                    tag: tag.optional(),
                })
            ),
        }),
    },
    DataList: {
        description: "List of records with icon, title, optional subtitle and chevron. Clicking a row expands its details.",
        props: z.object({
            title: z.string().optional(),
            items: z.array(
                z.object({
                    title: z.string(),
                    subtitle: z.string().optional(),
                    details: z.string().optional().describe("Shown when the row is expanded"),
                    tag: tag.optional(),
                })
            ),
        }),
    },
    SimpleList: {
        description: "Plain short unordered list with round dots.",
        props: z.object({
            title: z.string().optional(),
            items: z.array(z.string()),
        }),
    },
    BulletList: {
        description: "Key points, highlights or recommendations with square bullets.",
        props: z.object({
            title: z.string().optional(),
            items: z.array(z.string()),
        }),
    },
    NumberedList: {
        description: "Ordered steps, instructions or rankings (1. 2. 3.).",
        props: z.object({
            title: z.string().optional(),
            items: z.array(
                z.object({
                    title: z.string(),
                    description: z.string().optional(),
                })
            ),
        }),
    },
    Tabs: {
        description: "Tabbed panels (e.g. Overview / Details / History). Each tab shows text, label/value rows, and/or another component by id (child), e.g. a DataTable or chart.",
        props: z.object({
            title: z.string().optional(),
            tabs: z.array(
                z.object({
                    label: z.string(),
                    body: z.string().optional(),
                    rows: z.array(row).optional(),
                    child: z.string().optional().describe("Id of another component to show inside this tab"),
                })
            ).describe("2-6 tabs"),
        }),
    },
    Alert: {
        description: "Important message the user must notice: error, warning, success confirmation or urgent info.",
        props: z.object({
            severity: z.enum(["error", "warning", "success", "info"]),
            title: z.string().optional(),
            message: z.string(),
            dismissible: z.boolean().optional().describe("Show a close button"),
        }),
    },
    KeyValue: {
        description: "Label : value pairs (e.g. ID : 1001, Type : Standard). A pair may show its value as a colored tag (e.g. Status : Active).",
        props: z.object({
            title: z.string().optional(),
            pairs: z.array(
                z.object({
                    label: z.string(),
                    value: z.string().optional(),
                    tag: tag.optional().describe("Show the value as a colored badge instead of text"),
                })
            ),
        }),
    },
    ProgressBar: {
        description: "STRAIGHT HORIZONTAL BAR shape (not a circle). A filled line with the percentage at its right end; can stack several labeled bars. Use when the user asks for a progress bar, or to compare progress of several items (tasks, goals, steps). Not for a ring; use ProgressCircle for that.",
        props: z.object({
            title: z.string().optional(),
            items: z.array(
                z.object({
                    label: z.string().optional(),
                    value: z.number(),
                    max: z.number().optional().describe("Maximum value, default 100"),
                    status: z.enum(["success", "info", "warning", "danger"]).optional().describe("Bar color, default info (blue)"),
                })
            ),
        }),
    },
    SearchList: {
        description: "List with a search box that filters the items as the user types. Use for longer lists the user may want to search.",
        props: z.object({
            title: z.string().optional(),
            placeholder: z.string().optional(),
            items: z.array(
                z.object({
                    title: z.string(),
                    subtitle: z.string().optional(),
                    tag: tag.optional(),
                })
            ),
        }),
    },
} satisfies CatalogDefinitions;

export const LUVELO_A2UI_COMPONENT_NAMES = Object.keys(luveloA2uiDefinitions);

export const LUVELO_A2UI_CATALOG_ID = "https://luvelo.app/a2ui/catalogs/generic/v1";
