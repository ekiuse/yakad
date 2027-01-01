import { after, before, test } from "node:test";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

/**
 * DOM interaction tests: real React rendering and event dispatch in jsdom,
 * covering behavior that static-markup / source-regex tests cannot see
 * (selection invalidation, clear actions, disabled slotted buttons,
 * pagination clamping, confirm-mode pickers, ...).
 *
 * Like tests/rtl-controls.test.tsx, the component tree is bundled with the
 * hoisted esbuild (CSS Modules stubbed out) because tsx cannot import
 * `.module.css`. jsdom likewise resolves from the hoisted root
 * node_modules; no new dependency is declared for this file.
 *
 * The jsdom globals are installed before the bundle is required, so
 * react-dom/client sees a DOM when it first loads. Each exported scenario
 * mounts its own root, drives it with `act`, and asserts with node:assert.
 */

const nodeRequire = createRequire(import.meta.url);

type Scenarios = Record<string, () => Promise<void>>;

let scenarios: Scenarios;
let outfile: string;
let dom: { window: { close: () => void } };

function installDomGlobals(): void {
    const { JSDOM } = nodeRequire("jsdom") as {
        JSDOM: new (
            html: string,
            options: Record<string, unknown>,
        ) => { window: Record<string, unknown> & { close: () => void } };
    };
    const jsdom = new JSDOM("<!doctype html><html><body></body></html>", {
        url: "http://localhost/",
        pretendToBeVisual: true,
    });
    dom = jsdom;
    const { window } = jsdom;

    // Radix/floating-ui pieces used by Select and DatePicker expect these
    // browser APIs; jsdom does not provide them.
    class ResizeObserverStub {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
    }
    window.ResizeObserver = ResizeObserverStub;
    if (typeof window.PointerEvent !== "function") {
        window.PointerEvent = window.MouseEvent;
    }
    if (typeof window.matchMedia !== "function") {
        window.matchMedia = (query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
        });
    }
    const elementPrototype = window.Element as { prototype: Record<string, unknown> };
    if (typeof elementPrototype.prototype.scrollIntoView !== "function") {
        elementPrototype.prototype.scrollIntoView = () => undefined;
    }
    if (typeof elementPrototype.prototype.hasPointerCapture !== "function") {
        elementPrototype.prototype.hasPointerCapture = () => false;
        elementPrototype.prototype.setPointerCapture = () => undefined;
        elementPrototype.prototype.releasePointerCapture = () => undefined;
    }

    const globals = globalThis as Record<string, unknown>;
    // Copy the whole jsdom window surface: libraries reference bare
    // globals (HTMLFormElement, CustomEvent, ...) and events constructed
    // from Node's own Event classes are rejected by jsdom dispatchEvent.
    for (const key of Object.getOwnPropertyNames(window)) {
        if (key in globals && key !== "Event" && !key.endsWith("Event")) continue;
        try {
            if (window[key] !== undefined) globals[key] = window[key];
        } catch {
            // Some window accessors throw outside a browsing context.
        }
    }
    globals.window = window;
    globals.document = window.document;
    globals.navigator = window.navigator;
    // React's scheduler keeps a MessageChannel port open; using jsdom's
    // lets window.close() in the after hook release it so the test
    // process can exit.
    if (window.MessageChannel !== undefined) {
        globals.MessageChannel = window.MessageChannel;
    }
    // React 19 requires this opt-in for act() outside a test renderer.
    globals.IS_REACT_ACT_ENVIRONMENT = true;
}

const bundleSource = /* tsx */ `
    import { strict as assert } from "node:assert";
    import { act, useState, type ReactElement } from "react";
    import { createRoot, type Root } from "react-dom/client";

    import { Autocomplete } from "./src/Autocomplete/Autocomplete.tsx";
    import { SearchBar } from "./src/SearchBar/SearchBar.tsx";
    import { Button } from "./src/Button/Button.tsx";
    import { List, ListItem } from "./src/List/List.tsx";
    import { ToggleButton, ToggleButtonGroup } from "./src/ToggleButton/ToggleButton.tsx";
    import { DataTable } from "./src/DataTable/DataTable.tsx";
    import { Snackbar } from "./src/Snackbar/Snackbar.tsx";
    import {
        FormControl,
        FormDescription,
        FormField,
        FormLabel,
        FormMessage,
    } from "./src/FormField/FormField.tsx";
    import {
        Select,
        SelectContent,
        SelectItem,
        SelectTrigger,
        SelectValue,
    } from "./src/Select/Select.tsx";
    import { DatePicker } from "./src/DatePicker/DatePicker.tsx";

    interface Mounted {
        container: HTMLElement;
        root: Root;
        rerender: (element: ReactElement) => Promise<void>;
        unmount: () => Promise<void>;
    }

    async function mount(element: ReactElement): Promise<Mounted> {
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => {
            root.render(element);
        });
        return {
            container,
            root,
            rerender: async (next) => {
                await act(async () => {
                    root.render(next);
                });
            },
            unmount: async () => {
                await act(async () => {
                    root.unmount();
                });
                container.remove();
            },
        };
    }

    /** Dispatch a bubbling click; returns false when a handler prevented default. */
    async function click(element: Element): Promise<boolean> {
        let notPrevented = true;
        await act(async () => {
            notPrevented = element.dispatchEvent(
                new window.MouseEvent("click", { bubbles: true, cancelable: true }),
            );
        });
        return notPrevented;
    }

    /** Type into a React-controlled input the way a browser would report it. */
    async function type(input: HTMLInputElement, value: string): Promise<void> {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        )?.set;
        assert.ok(setter, "jsdom input value setter exists");
        await act(async () => {
            setter.call(input, value);
            input.dispatchEvent(new window.Event("input", { bubbles: true }));
        });
    }

    function byLabel(container: ParentNode, label: string): HTMLElement {
        const element = container.querySelector<HTMLElement>(
            '[aria-label="' + label + '"]',
        );
        assert.ok(element, "element with aria-label " + JSON.stringify(label));
        return element;
    }

    export async function autocompleteTypingClearsSelection(): Promise<void> {
        const options = [
            { value: "de", label: "Germany" },
            { value: "fr", label: "France" },
        ];
        const changes: Array<string | undefined> = [];

        // Uncontrolled: typing away from the selected label clears the
        // selection, notifies once, and empties the hidden form input.
        const view = await mount(
            <Autocomplete
                name="country"
                label="Country"
                options={options}
                defaultValue="de"
                onValueChange={(value) => changes.push(value)}
            />,
        );
        try {
            const input = view.container.querySelector<HTMLInputElement>(
                'input[role="combobox"]',
            );
            const hidden = view.container.querySelector<HTMLInputElement>(
                'input[type="hidden"][name="country"]',
            );
            assert.ok(input && hidden);
            assert.equal(input.value, "Germany");
            assert.equal(hidden.value, "de");

            await type(input, "Germx");
            assert.deepEqual(changes, [undefined]);
            assert.equal(hidden.value, "", "stale selection is not submitted");
            assert.equal(input.value, "Germx");
        } finally {
            await view.unmount();
        }

        // Controlled with a parent that ignores the notification: the
        // hidden input still must not submit the stale selection.
        const controlled = await mount(
            <Autocomplete
                name="country"
                label="Country"
                options={options}
                value="fr"
                onValueChange={(value) => changes.push(value)}
            />,
        );
        try {
            const input = controlled.container.querySelector<HTMLInputElement>(
                'input[role="combobox"]',
            );
            const hidden = controlled.container.querySelector<HTMLInputElement>(
                'input[type="hidden"][name="country"]',
            );
            assert.ok(input && hidden);
            assert.equal(hidden.value, "fr");

            await type(input, "Fra");
            assert.equal(hidden.value, "");
            assert.deepEqual(changes, [undefined, undefined]);
        } finally {
            await controlled.unmount();
        }
    }

    export async function searchBarClear(): Promise<void> {
        // readOnly: no clear affordance is rendered at all.
        const readOnlyView = await mount(
            <SearchBar label="Search" defaultValue="abc" readOnly />,
        );
        try {
            assert.equal(
                readOnlyView.container.querySelector('[aria-label="Clear search"]'),
                null,
                "readOnly search bar hides the clear button",
            );
        } finally {
            await readOnlyView.unmount();
        }

        // Editable: clearing fires onChange (reading ""), onValueChange and
        // onClear exactly once, and empties the field.
        const changeValues: string[] = [];
        const valueChanges: string[] = [];
        let clears = 0;
        const view = await mount(
            <SearchBar
                label="Search"
                defaultValue="abc"
                onChange={(event) => changeValues.push(event.currentTarget.value)}
                onValueChange={(value) => valueChanges.push(value)}
                onClear={() => {
                    clears += 1;
                }}
            />,
        );
        try {
            await click(byLabel(view.container, "Clear search"));
            assert.deepEqual(changeValues, [""]);
            assert.deepEqual(valueChanges, [""]);
            assert.equal(clears, 1);
            const input = view.container.querySelector<HTMLInputElement>(
                'input[type="search"]',
            );
            assert.equal(input?.value, "");
            assert.equal(
                view.container.querySelector('[aria-label="Clear search"]'),
                null,
                "clear button unmounts once empty",
            );
        } finally {
            await view.unmount();
        }
    }

    export async function buttonAsChildDisabled(): Promise<void> {
        let buttonClicks = 0;
        let anchorClicks = 0;
        const view = await mount(
            <Button
                asChild
                disabled
                onClick={() => {
                    buttonClicks += 1;
                }}
            >
                <a
                    href="#settings"
                    onClick={() => {
                        anchorClicks += 1;
                    }}
                >
                    Settings
                </a>
            </Button>,
        );
        try {
            const anchor = view.container.querySelector("a");
            assert.ok(anchor);
            assert.equal(anchor.getAttribute("aria-disabled"), "true");
            assert.equal(anchor.tabIndex, -1);
            const notPrevented = await click(anchor);
            assert.equal(buttonClicks, 0, "Button onClick does not fire");
            assert.equal(anchorClicks, 0, "child onClick does not fire");
            assert.equal(notPrevented, false, "navigation is prevented");
            assert.notEqual(window.location.hash, "#settings");
        } finally {
            await view.unmount();
        }

        // Sanity: the enabled slotted button still activates.
        const enabled = await mount(
            <Button
                asChild
                onClick={() => {
                    buttonClicks += 1;
                }}
            >
                <a
                    href="#settings"
                    onClick={(event) => {
                        event.preventDefault();
                        anchorClicks += 1;
                    }}
                >
                    Settings
                </a>
            </Button>,
        );
        try {
            const anchor = enabled.container.querySelector("a");
            assert.ok(anchor);
            await click(anchor);
            assert.equal(buttonClicks, 1);
            assert.equal(anchorClicks, 1);
        } finally {
            await enabled.unmount();
        }
    }

    export async function listItemHrefAndOnClick(): Promise<void> {
        let clicks = 0;
        const view = await mount(
            <List>
                <ListItem
                    headline="Account"
                    href="#account"
                    onClick={() => {
                        clicks += 1;
                    }}
                />
            </List>,
        );
        try {
            const anchor = view.container.querySelector("a");
            assert.ok(anchor, "href renders a real anchor");
            assert.equal(anchor.getAttribute("href"), "#account");
            // anchor.click() (not a synthetic dispatch) runs jsdom's
            // activation behavior, so navigation really happens.
            await act(async () => {
                anchor.click();
                // jsdom performs hash navigation as a queued task.
                await new Promise((resolve) => setTimeout(resolve, 0));
            });
            assert.equal(clicks, 1, "onClick fires alongside the href");
            assert.equal(window.location.hash, "#account", "anchor navigates");
        } finally {
            window.location.hash = "";
            await view.unmount();
        }
    }

    export async function toggleButtonGroupAllowEmpty(): Promise<void> {
        // allowEmpty=false: re-clicking the only selection is a no-op and
        // emits no duplicate change events.
        const lockedChanges: unknown[] = [];
        const lockedPressed: boolean[] = [];
        const locked = await mount(
            <ToggleButtonGroup
                label="Alignment"
                allowEmpty={false}
                defaultValue="left"
                onValueChange={(value) => lockedChanges.push(value)}
            >
                <ToggleButton
                    value="left"
                    onPressedChange={(pressed) => lockedPressed.push(pressed)}
                >
                    Left
                </ToggleButton>
                <ToggleButton value="right">Right</ToggleButton>
            </ToggleButtonGroup>,
        );
        try {
            const [left, right] = locked.container.querySelectorAll("button");
            assert.ok(left && right);
            assert.equal(left.getAttribute("aria-pressed"), "true");

            await click(left);
            assert.deepEqual(lockedChanges, [], "locked selection emits nothing");
            assert.deepEqual(lockedPressed, []);
            assert.equal(left.getAttribute("aria-pressed"), "true");

            await click(right);
            assert.deepEqual(lockedChanges, ["right"]);
            assert.equal(right.getAttribute("aria-pressed"), "true");
            assert.equal(left.getAttribute("aria-pressed"), "false");
        } finally {
            await locked.unmount();
        }

        // allowEmpty (default): re-clicking clears with exactly one event.
        const changes: unknown[] = [];
        const pressedChanges: boolean[] = [];
        const view = await mount(
            <ToggleButtonGroup
                label="Alignment"
                defaultValue="left"
                onValueChange={(value) => changes.push(value)}
            >
                <ToggleButton
                    value="left"
                    onPressedChange={(pressed) => pressedChanges.push(pressed)}
                >
                    Left
                </ToggleButton>
                <ToggleButton value="right">Right</ToggleButton>
            </ToggleButtonGroup>,
        );
        try {
            const [left] = view.container.querySelectorAll("button");
            assert.ok(left);
            await click(left);
            assert.deepEqual(changes, [undefined], "exactly one clear event");
            assert.deepEqual(pressedChanges, [false]);
            assert.equal(left.getAttribute("aria-pressed"), "false");
        } finally {
            await view.unmount();
        }
    }

    export async function dataTablePaginationClamp(): Promise<void> {
        const rows = ["One", "Two", "Three", "Four", "Five"].map((name, index) => ({
            id: String(index + 1),
            name,
        }));
        const paginationChanges: Array<{ pageIndex: number; pageSize: number }> = [];
        const element = (
            <DataTable
                label="Rows"
                data={rows}
                getRowId={(row) => row.id}
                columns={[{ id: "name", header: "Name", accessor: (row) => row.name }]}
                pagination={{ pageIndex: 9, pageSize: 2 }}
                onPaginationChange={(pagination) => paginationChanges.push(pagination)}
            />
        );
        const view = await mount(element);
        try {
            // Out-of-range page clamps to the last page for rendering and
            // the correction is reported to the controlled parent once.
            assert.deepEqual(paginationChanges, [{ pageIndex: 2, pageSize: 2 }]);
            const cells = [...view.container.querySelectorAll("tbody td")].map(
                (cell) => cell.textContent,
            );
            assert.deepEqual(cells, ["Five"]);
            assert.match(view.container.textContent ?? "", /3 \\/ 3/);
            const next = byLabel(view.container, "Next page") as HTMLButtonElement;
            assert.equal(next.disabled, true, "next is disabled on the last page");

            // A parent that ignores the correction is not notified again
            // on re-render with the same out-of-range page.
            await view.rerender(element);
            assert.deepEqual(paginationChanges, [{ pageIndex: 2, pageSize: 2 }]);
        } finally {
            await view.unmount();
        }
    }

    export async function snackbarStandaloneActionDismisses(): Promise<void> {
        let actions = 0;
        function Harness() {
            const [open, setOpen] = useState(true);
            return open ? (
                <Snackbar
                    message="Changes saved"
                    action={{
                        label: "Undo",
                        onAction: () => {
                            actions += 1;
                        },
                    }}
                    onDismiss={() => setOpen(false)}
                />
            ) : null;
        }
        const view = await mount(<Harness />);
        try {
            const undo = [...view.container.querySelectorAll("button")].find(
                (button) => button.textContent === "Undo",
            );
            assert.ok(undo);
            await click(undo);
            assert.equal(actions, 1, "action handler fires");
            assert.equal(
                view.container.querySelector('[data-slot="snackbar"]'),
                null,
                "action dismisses the standalone snackbar",
            );
        } finally {
            await view.unmount();
        }
    }

    export async function formFieldSelectTriggerAria(): Promise<void> {
        const view = await mount(
            <FormField id="country-field" name="country" required error="Choose a country">
                <FormLabel>Country</FormLabel>
                <FormControl>
                    <Select>
                        <SelectTrigger>
                            <SelectValue placeholder="Choose" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="de">Germany</SelectItem>
                        </SelectContent>
                    </Select>
                </FormControl>
                <FormDescription>Where you live</FormDescription>
                <FormMessage />
            </FormField>,
        );
        try {
            const trigger = view.container.querySelector<HTMLElement>(
                '[data-slot="select-trigger"]',
            );
            assert.ok(trigger, "select trigger renders");
            assert.equal(trigger.id, "country-field", "FormControl id reaches the trigger");
            assert.match(trigger.getAttribute("aria-labelledby") ?? "", /country-field-label/);
            const describedBy = trigger.getAttribute("aria-describedby") ?? "";
            assert.match(describedBy, /country-field-description/);
            assert.match(describedBy, /country-field-message/);
            assert.equal(trigger.getAttribute("aria-invalid"), "true");
            assert.equal(trigger.getAttribute("aria-required"), "true");

            const label = view.container.querySelector("label");
            assert.equal(label?.htmlFor, "country-field");
            // Every referenced id actually exists in the document.
            for (const id of [
                ...(trigger.getAttribute("aria-labelledby") ?? "").split(/\\s+/),
                ...describedBy.split(/\\s+/),
            ]) {
                if (id) assert.ok(document.getElementById(id), "referenced id " + id);
            }
        } finally {
            await view.unmount();
        }
    }

    export async function datePickerConfirmMode(): Promise<void> {
        const changes: Array<string | undefined> = [];
        const view = await mount(
            <DatePicker
                name="date"
                label="Date"
                defaultValue="2027-01-15"
                onValueChange={(value) => changes.push(value)}
            />,
        );
        const trigger = () =>
            view.container.querySelector<HTMLElement>(
                '[data-slot="date-picker-trigger"]',
            );
        const nativeInput = () =>
            view.container.querySelector<HTMLInputElement>('input[type="date"]');
        const dayButton = (iso: string) =>
            document.querySelector<HTMLElement>('[data-date="' + iso + '"]');
        const footerButton = (text: string) =>
            [...document.querySelectorAll("button")].find(
                (button) => button.textContent === text,
            );
        try {
            assert.ok(trigger());
            assert.equal(nativeInput()?.value, "2027-01-15");

            // Picking a day only edits the draft: nothing commits until OK.
            await click(trigger() as HTMLElement);
            const day = dayButton("2027-01-20");
            assert.ok(day, "calendar opens in a portal");
            await click(day);
            assert.deepEqual(changes, [], "day click does not commit");
            assert.equal(nativeInput()?.value, "2027-01-15");
            assert.equal(day.getAttribute("data-selected"), "true");

            const ok = footerButton("OK");
            assert.ok(ok);
            await click(ok);
            assert.deepEqual(changes, ["2027-01-20"], "OK commits the draft");
            assert.equal(nativeInput()?.value, "2027-01-20");
            assert.equal(dayButton("2027-01-20"), null, "popover closes on OK");

            // Cancel reverts a new draft without notifying.
            await click(trigger() as HTMLElement);
            const otherDay = dayButton("2027-01-22");
            assert.ok(otherDay);
            await click(otherDay);
            const cancel = footerButton("Cancel");
            assert.ok(cancel);
            await click(cancel);
            assert.deepEqual(changes, ["2027-01-20"], "Cancel does not commit");
            assert.equal(nativeInput()?.value, "2027-01-20");
        } finally {
            await view.unmount();
        }
    }
`;

before(async () => {
    installDomGlobals();

    const esbuild = nodeRequire("esbuild") as typeof import("esbuild");
    outfile = join(process.cwd(), `tests/.interaction-render-${process.pid}.cjs`);
    await esbuild.build({
        stdin: {
            contents: bundleSource,
            resolveDir: process.cwd(),
            loader: "tsx",
        },
        bundle: true,
        format: "cjs",
        platform: "node",
        outfile,
        jsx: "automatic",
        plugins: [
            {
                name: "css-modules",
                setup(build) {
                    build.onLoad({ filter: /\.css$/ }, () => ({
                        contents:
                            "const classes = new Proxy({}, { get(_target, key) { return typeof key === 'string' ? key : undefined; } }); export default classes;",
                        loader: "js",
                    }));
                },
            },
        ],
    });
    scenarios = nodeRequire(outfile) as Scenarios;
});

after(() => {
    if (outfile) rmSync(outfile, { force: true });
    dom?.window.close();
    // The bundled React scheduler (and Radix layers) leave MessageChannel
    // ports open after the last root unmounts; they are ref'd, so the
    // test process would never exit. Unref any that remain — no scenario
    // is still running at this point.
    const getActiveHandles = (
        process as unknown as {
            _getActiveHandles?: () => Array<{
                constructor: { name: string };
                unref?: () => void;
            }>;
        }
    )._getActiveHandles;
    for (const handle of getActiveHandles?.() ?? []) {
        if (handle.constructor.name === "MessagePort") handle.unref?.();
    }
});

test("Autocomplete typing clears the selection and hidden input", async () => {
    await scenarios.autocompleteTypingClearsSelection();
});

test("SearchBar hides clear when readOnly and clear fires onChange", async () => {
    await scenarios.searchBarClear();
});

test("Button asChild disabled swallows clicks; enabled still activates", async () => {
    await scenarios.buttonAsChildDisabled();
});

test("ListItem href and onClick both fire", async () => {
    await scenarios.listItemHrefAndOnClick();
});

test("ToggleButtonGroup allowEmpty emits no duplicate events", async () => {
    await scenarios.toggleButtonGroupAllowEmpty();
});

test("DataTable clamps an out-of-range page and notifies once", async () => {
    await scenarios.dataTablePaginationClamp();
});

test("Snackbar standalone action dismisses", async () => {
    await scenarios.snackbarStandaloneActionDismisses();
});

test("FormField + Select trigger receives id and ARIA references", async () => {
    await scenarios.formFieldSelectTriggerAria();
});

test("DatePicker confirm mode commits only on OK", async () => {
    await scenarios.datePickerConfirmMode();
});
