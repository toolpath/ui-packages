# Toolpath UI

React components and a Tailwind CSS theme for Toolpath applications: form controls,
menus, dialogs, tables, resizable panels, and feedback, and the DFM views. No Engine
API key or SDK is required to use this package.

- [Install and configure styles](#install)
- [Quick start](#quick-start)
- [Theme and dark mode](#theme-and-dark-mode)
- [Component catalog](#component-catalog)
- [Composition examples](#composition-examples)
- [DFM views](#dfm-views)
- [Troubleshooting](#troubleshooting)
- [Working on this package](#working-on-this-package)

## Install

```sh
npm install @toolpath/ui
```

Your application must provide these peer dependencies:

| Dependency    | Supported range |
| ------------- | --------------- |
| `react`       | `^19.2.0`       |
| `react-dom`   | `^19.2.0`       |
| `tailwindcss` | `^4.0.0`        |

For a new application, install them alongside the package:

```sh
npm install @toolpath/ui react@^19.2.0 react-dom@^19.2.0 tailwindcss@^4
```

The DFM views bring `@toolpath/dfm` with them. To import its rules and checker in
your own code, add it to your own dependencies too:

```sh
npm install @toolpath/dfm
```

The JavaScript package is ESM; use `import`, not `require()`. TypeScript declarations
are included. The package declares Node.js 20 or newer for Node-based consumers;
the repository's contributor toolchain is separate.

Use this package through a React application bundler. Direct, unbundled Node ESM
imports currently fail on the table dependency's directory imports
(`ERR_UNSUPPORTED_DIR_IMPORT`). For server-rendered applications, verify the
framework's server bundling configuration as well as the client build.

### Configure Tailwind CSS v4

Configure Tailwind's build integration for your application first. Installing
`tailwindcss` alone does not configure your bundler: follow the official
[Vite](https://tailwindcss.com/docs/installation/using-vite) or
[PostCSS](https://tailwindcss.com/docs/installation/using-postcss) instructions.

In the global stylesheet processed by Tailwind, import these in order:

```css
@import 'tailwindcss';
@import '@toolpath/ui/theme.css';
```

Load that stylesheet through your application's entry point or framework root.
The theme is Tailwind input, not a precompiled component stylesheet. Its
`@source './src'` directive scans the component source shipped in the package;
you do not need to add `node_modules/@toolpath/ui` to a separate content list.

Import components and types from `@toolpath/ui`. The other public subpaths are
`@toolpath/ui/theme.css` and `@toolpath/ui/package.json`; paths such as
`@toolpath/ui/button` and `@toolpath/ui/src/button` are not public imports.

## Quick start

This controlled form labels its input and leaves saving to the application:

```tsx
import { useState } from 'react'
import { Button, Input } from '@toolpath/ui'

export const PartForm = ({ onSave }: { onSave: (name: string) => void }) => {
  const [name, setName] = useState('')

  return (
    <form
      className="flex max-w-sm flex-col gap-3 font-body"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(name.trim())
      }}
    >
      <label htmlFor="part-name">Part name</label>
      <Input
        id="part-name"
        name="part-name"
        value={name}
        onValueChange={(value) => setName(value ?? '')}
        placeholder="Mounting bracket"
        required
      />
      <Button variant="primary" type="submit" disabled={!name.trim()}>
        Save part
      </Button>
    </form>
  )
}
```

Interactive examples belong in a client component when your framework uses React
Server Components. Place `'use client'` before imports in that component; import
the global stylesheet through the framework's supported CSS entry point.

## Theme and dark mode

The theme defines Toolpath colors, font families, and small text sizes. It also
replaces Tailwind's `gray` and `zinc` palettes, so importing it affects your
application's utilities as well as these components.

Useful utilities include `bg-primary`, `text-info`, `text-danger`, `bg-tag-blue`,
`font-body`, `font-display`, `font-mono`, `text-2xs`, and `text-3xs`.

### Fonts

The font families are Open Sans (`font-body`), Nunito (`font-display`), and Roboto
Mono (`font-mono`). Font files are not bundled or downloaded by this package.
Load them through your application's font setup, or use the supplied system-font
fallbacks. Apply `font-body` to your application shell if you want it as the
application's default font.

Override tokens after importing the theme, for example:

```css
@import 'tailwindcss';
@import '@toolpath/ui/theme.css';

@theme {
  --color-primary: #2563eb;
  --color-primary-darken: #1d4ed8;
  --font-body: 'Inter', ui-sans-serif, system-ui, sans-serif;
}
```

Load Inter yourself if you use that override. Change a color's companion tokens,
such as `primary-darken`, when you also want its hover/active color to change.

### Dark mode

Add the `dark` class to the document's `<html>` element to activate the theme's
`dark:` utilities. Remove it for light mode. There is no package-wide theme
provider, automatic OS preference selection, or persisted theme preference.

Use the document root rather than only a nested application container: menus,
combobox popovers, tooltips, dialogs, and feedback use portals outside their
trigger's DOM subtree.

Set your application's background and text colors too, for example
`bg-white text-gray-900 dark:bg-zinc-950 dark:text-zinc-100` on its shell. The theme
does not apply page-wide background or text styles automatically.

### Classes and icons

Most components accept `className`, merged with their defaults using the exported
`cn` helper (`clsx` plus `tailwind-merge`). The target varies: `Input.className`
styles its wrapper, while `Button.className` styles its inner visual surface.
Use component props for supported sizes and variants before overriding classes.

Icons are application-supplied children or icon components where supported. The
package uses Phosphor internally but does not re-export its icon library. Give
icon-only buttons an accessible name; a tooltip alone is not a label.

## Component catalog

All names below are root exports from `@toolpath/ui`. Compound components expose
their parts as properties, such as `Menu.Item`, rather than separate imports.
The included TypeScript declarations describe the complete prop types for your
installed version.

| Export                                      | Use and notable API                                                                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                                    | Actions or links (`asLink` + `href`). `variant`, `size`, `shape`, `full`, `disabled`, `disabledReason`, `isLoading`.                                                              |
| `IconButton`                                | Icon-only actions, optionally `toggled` or with `IconButton.Indicator`.                                                                                                           |
| `Input`                                     | Text, search, or numeric input; requires `id` and `name`. `onValueChange` receives a string, or `null` when a number input is cleared.                                            |
| `DatePicker` / `DateTimePicker`             | Controlled dates or local date-times. `value`, `onValueChange`, `precision`, `hourCycle`, `min`, `max`, `size`, `variant`; canonical form submission.                             |
| `DateRangePicker`                           | Controlled inclusive day range over two months. `value` (`{ from, to }`), `onValueChange`, `min`, `max`, `maxDays`, `size`, `variant`.                                            |
| `TextArea`                                  | Multiline text input.                                                                                                                                                             |
| `QuantityInput`                             | Controlled number with increment/decrement buttons; `value`, `onValueChange`, `min`, `max`, `step`.                                                                               |
| `Checkbox`, `Star`, `Pin`                   | Controlled `checked`, required `name`, and `onChange(checked, { shiftKey })`. Checkbox also supports `indeterminate`.                                                             |
| `Switch`                                    | Boolean control with `checked` and `onCheckedChange`.                                                                                                                             |
| `Slider`                                    | Numeric control with `value` and `onValueChange`; the callback receives a number.                                                                                                 |
| `Combobox`                                  | Selection/search with required `items`; `Button`, `Trigger`, `Value`, `Input`, `Popover`, `List`, `Item`, `ItemIndicator`, `Empty`, `Group`, `GroupLabel`, `Icon`, `useCombobox`. |
| `Menu`                                      | Dropdown or context menu (`context`); `Trigger`, `Popover`, `Item` (`icon`, `description`), `Divider`, `Submenu`, `SubmenuTrigger`, `useMenu`.                                    |
| `Tooltip`                                   | Wrap one element and supply `tip`; supports placement and delay props. Creates its own provider. Without a `tip` it stays closed, its child unmoved.                              |
| `Dialog`                                    | Promise-based confirmations; `Provider`, `useDialog`, `Title`, `Message`, `Actions`, `Confirm`, `Dismiss`.                                                                        |
| `Toast`                                     | Bottom-right feedback stack; `Provider`, `List`, `useToastManager`.                                                                                                               |
| `Notification`                              | Top-center feedback stack; `Provider`, `List`, `useNotificationManager`.                                                                                                          |
| `Tabs`                                      | Controlled navigation with `value` and `onValueChange`; `List`, `Tab`, `useTabs`. Render the selected content yourself.                                                           |
| `Toggle`                                    | Controlled segmented choice with `value` and `onValueChange`; `Item`, `useToggle`. With exactly two items, activating either switches to the other value.                         |
| `ToolDock`                                  | Toolbar for many tools, `spread` (pins and All tools) or `grouped` (menus); `defaultLayout`, `LayoutToggle`. See below.                                                           |
| `Table`                                     | Data table with a header element and row render function; sorting, selection, grouping, tree, and virtualization options. See below.                                              |
| `EditableCell`, `useEditableGrid`           | Inline editing and grid navigation. The application parses/validates committed strings and persists changes.                                                                      |
| `TreeGroup`, `TreeGuide`                    | Rows folded under a header, for lists that lay out their own rows. `label`, `expanded`, `onExpandedChange`; `Header`, `Toggle` (`disabledReason`), `Items`. See below.            |
| `Panels`                                    | Resizable layout; `Group`, `Panel`, `Separator`, `Collapsed`, layout/ref hooks, and related types.                                                                                |
| `ScrollArea`                                | Scrollable container; optional render function receives `{ hasOverflow }`. Give it a constrained size.                                                                            |
| `Pagination`                                | One-based `page`, `onClick(page)`, and `pagination: { totalPages, perPage }`. The application fetches or slices the data.                                                         |
| `Breadcrumbs`                               | Responsive trail with `Breadcrumbs.Item`; each item uses `to`, with optional `current` or `previous`.                                                                             |
| `Link`, `LinkProvider`, `useLinkContext`    | Styled anchors, with an optional application router adapter.                                                                                                                      |
| `Callout`, `useDismissedCallouts`           | Anchored guidance with `Trigger` and `Content` (`closeLabel`); dismissal is remembered by `id` unless `rememberDismissed={false}`.                                                |
| `HelpPopover`                               | A `?` button that opens a short explanation on hover, click, Enter or Space; `label`, `title`, `openOnHover`, `size`, `side`, `align`, `popupProps`. See below.                   |
| `Tour`                                      | Controlled walk through on-screen controls, one anchored step at a time; `open`, `steps`, `step`, `onStepChange`, `onClose(reason)`, `labels`, `finalFocus`. See below.           |
| `Alert`                                     | A message inside the page: `variant` (`info`, `warning`, `danger`, `success`), `title`, `icon`, `action`, `onDismiss`. See below.                                                 |
| `EmptyState`                                | What an empty list or panel shows: `title`, `description`, `icon`, `action`, `headingLevel`, `size` (`page` or `compact`). See below.                                             |
| `Badge`                                     | Compact label with `size` and `variant`.                                                                                                                                          |
| `ProgressBar`                               | Numeric `progress` in the range 0–100, not 0–1.                                                                                                                                   |
| `Card`                                      | Bordered content container.                                                                                                                                                       |
| `Field`                                     | Settings-row layout with `title`, optional `description`/`content`, and a control as children. It does not create an input label.                                                 |
| `FormField`                                 | A labelled form control: `label`, the control as children, and optional `help` beside the label. See below.                                                                       |
| `PageHeader`                                | Page title with optional actions as children.                                                                                                                                     |
| `Attribution`                               | Activity metadata composed with `Action`, `By`, and `At` (`date`, optional `hideTime`).                                                                                           |
| `RulesEditor`, `FeaturePanel`, `ReachChart` | The DFM views over `@toolpath/dfm`, and their parts. See [DFM views](#dfm-views).                                                                                                 |
| `cn`                                        | Merge conditional classes and conflicting Tailwind utilities.                                                                                                                     |

Unit preference helpers live in
[`@toolpath/app-support`](https://www.npmjs.com/package/@toolpath/app-support),
with React hooks at `@toolpath/app-support/react`.

### Date and time selection

```tsx
import { DatePicker, DateRangePicker, DateTimePicker } from '@toolpath/ui'

<DatePicker label="Date" value={date} onValueChange={setDate} />
<DatePicker label="Month" precision="month" value={month} onValueChange={setMonth} />
<DatePicker label="Year" precision="year" value={year} onValueChange={setYear} />
<DateTimePicker label="Expiration" value={expiration} onValueChange={setExpiration} hourCycle={24} />
<DateRangePicker label="Period" value={period} onValueChange={setPeriod} maxDays={366} />
```

Both components are controlled: `value` is a canonical string or `null`, and `onValueChange`
receives the same type. `DatePicker` precision defaults to `day`; year, month, and day
values use `YYYY`, `YYYY-MM`, and `YYYY-MM-DD`. Precision controls the selection, while
calendar navigation always includes the larger units. `DateTimePicker` uses minute precision
and `YYYY-MM-DDTHH:mm`, with one editable field and one calendar/hour/minute popup. Every
minute is selectable. `hourCycle` accepts `12` or `24` and defaults to the runtime locale;
it changes presentation only. Set `hourCycle` explicitly for consistent server/browser rendering.
An optional `defaultTime` (`HH:mm`) supplies a time when a date is selected without one, or
when a date-only typed entry loses focus.

Date-time values are local wall-clock values, **without a time zone or UTC offset**. The
caller chooses a time zone and resolves daylight-saving gaps and repeated times before
converting to an instant. The picker never converts through JavaScript `Date` or silently
rounds a selected minute.

`min` and `max` are inclusive canonical strings in the same format as `value`; date-time
bounds include the time. `name` submits the canonical value through a hidden input.
Incomplete, malformed, and out-of-range edits stay visible, emit `null`, clear the submitted
value, and block native form submission. An empty optional value is valid. `required`,
`disabled`, `readOnly`, `invalid`, `aria-describedby`, `id`, and `className` are supported.
`open` and `onOpenChange` optionally control popup visibility, for example when selecting a
custom option in another field. `invalid` blocks native submission as well as exposing the
error state; provide explanatory text through `aria-describedby`. Disabled fields are omitted
from form submission.

`size` and `variant` match `Input`, and the picker draws its own field and focus ring, so
place it beside other controls rather than inside one. The text field shows its expected
format: ISO date components followed by a space and the time for date-times. Use the down
arrow to open the popup. The
calendar follows the WAI-ARIA date picker keyboard model (arrows, Home/End, PageUp/PageDown,
and Shift+PageUp/PageDown for years), and the hour and minute columns are radio groups.
Escape returns focus to the field. In a `role="dialog"` or `role="alertdialog"`, the popup
stays inside that focus boundary. The date-time popup stacks its clock below the calendar on
narrow screens.

`DateRangePicker` selects an inclusive range of `YYYY-MM-DD` days, `{ from, to }`, from two
months shown side by side (stacked on narrow screens). Its button shows the range, such as
"Jan 20 – Feb 9, 2026". Two days chosen in either order make a new range, the earlier one
first. `onValueChange` is called only with a complete
range, which closes the popup, and Escape or an outside press keeps the previous one. `min` and
`max` bound both ends, and `maxDays` limits the length, counting both ends, either way from the first day chosen. `size` and `variant`
match `Input`; `className` is applied last, so it can restyle the button to sit among other
controls.

Exported types: `DatePickerProps`, `DatePickerPrecision`, `DateTimePickerProps`, `DateRange`,
and `DateRangePickerProps`.

## Composition examples

### Forms and control state

Callback names are component-specific: use `onValueChange` for `Input`, `QuantityInput`,
`DatePicker`, `DateTimePicker` and `DateRangePicker`, `onChange` for `Checkbox`, and `onCheckedChange` for
`Switch`.
Input number values are still strings; parse them explicitly at your application
boundary. A checkbox cannot be both `checked` and `indeterminate`.

`Button` defaults to `type="button"`. Set `type="submit"` for form submission
and handle submission on the form, as in the quick start. On a native Button, an
`onClick` handler prevents the button's default action. `isLoading` replaces the label
with an animation; also pass `disabled` to prevent repeated activation.

Where a button is off for a reason the user can act on, pass `disabledReason` rather
than `disabled`. The button looks disabled but stays focusable: it is `aria-disabled`,
described by the reason, and shows the reason as a tooltip on hover, focus and tap (a
tapped reason closes at a press elsewhere or after a few seconds; Escape closes it too). A press shows
the reason instead of calling `onClick` or submitting the form. The button is the same
element with or without a reason, so it keeps its place and its focus as one comes and goes.

```tsx
<Button variant="primary" disabledReason={edits ? undefined : 'Nothing to apply'} onClick={apply}>
  Apply
</Button>
```

For a labelled field, `FormField` wraps its control in a `<label>`, so clicking the text
focuses the control. Its `help`, such as a `HelpPopover`, sits at the label's end but
outside the label, so it does not become part of the control's name.

```tsx
<FormField
  label="Machining rate"
  help={<HelpPopover label="About Machining rate">What an hour of machining costs.</HelpPopover>}
>
  <Input id="rate" name="rate" />
</FormField>
```

| Prop             | Values                                                                  | Default   |
| ---------------- | ----------------------------------------------------------------------- | --------- |
| `Button.variant` | `default`, `primary`, `secondary`, `info`, `muted`, `danger`, `success` | `default` |
| `Button.size`    | `sm`, `md`, `lg`                                                        | `md`      |
| `Button.shape`   | `default`, `pill`                                                       | `default` |
| `Input.variant`  | `default`, `secondary`, `muted`, `ghost`                                | `default` |
| `Input.size`     | `md`, `lg`, `xl`                                                        | `lg`      |

Size and variant options are component-specific; they are not a shared enum.

### Searchable selection

`items` supplies the available values. The example uses strings. For object
values, `itemToStringLabel` controls display text, `itemToStringValue` controls
the submitted string, and `isItemEqualToValue` customizes equality checks.

```tsx
import { useState } from 'react'
import { Combobox } from '@toolpath/ui'

const materials = ['Aluminum', 'Steel', 'Titanium']

export const MaterialSelect = () => {
  const [material, setMaterial] = useState<string | null>(null)

  return (
    <Combobox items={materials} value={material} onValueChange={setMaterial} name="material">
      <Combobox.Trigger nativeButton aria-label="Material" className="rounded border px-3 py-1">
        <Combobox.Value placeholder="Choose material" />
      </Combobox.Trigger>
      <Combobox.Input aria-label="Search materials" placeholder="Search materials" />
      <Combobox.Popover>
        <Combobox.Empty>No matching materials</Combobox.Empty>
        <Combobox.List>
          {(item: string) => (
            <Combobox.Item key={item} value={item}>
              {item}
            </Combobox.Item>
          )}
        </Combobox.List>
      </Combobox.Popover>
    </Combobox>
  )
}
```

`Combobox.Button` is the styled convenience trigger with a value, placeholder,
and caret. Its `className` goes after its own classes, so where yours and one
of its own set the same thing, such as the ring color, yours is used. Use
`Combobox.Trigger` when you need custom trigger attributes or rendering. Keep the input beside the trigger; it appears while the popup is open.

### Menus

Use the `render` prop to make the trigger a Button without nesting two buttons:

```tsx
import { Button, Menu } from '@toolpath/ui'

export const PartMenu = ({ onRename }: { onRename: () => void }) => (
  <Menu>
    <Menu.Trigger nativeButton render={<Button>Part actions</Button>} />
    <Menu.Popover>
      <Menu.Item onClick={onRename}>Rename</Menu.Item>
      <Menu.Divider />
      <Menu.Item disabled>Download unavailable</Menu.Item>
    </Menu.Popover>
  </Menu>
)
```

`Menu.Item` takes an `icon`, centred on its first line, and a `description`: a quieter
line under the label, read as the item's description. On a disabled item, use it to say
why the item is off; it stays legible while the label is greyed. Give the `Menu.Popover`
a width such as `className="max-w-60"` for long descriptions to wrap.

```tsx
<Menu.Item disabled icon={<CheckCircleIcon aria-hidden />} description="Approve the estimate first">
  Move to Quote
</Menu.Item>
```

For a right-click menu, use `<Menu context>` and put the target inside
`Menu.Trigger`. Submenus use `Menu.Submenu`, `Menu.SubmenuTrigger`, and their own
`Menu.Popover`.

### Tool dock

`ToolDock` is a toolbar for more tools than fit on a bar. It has two layouts:

- `spread`: the pinned tools sit on the bar as buttons. **All tools** opens a
  panel with every tool, a column per group, where each tool can be flipped and
  pinned.
- `grouped`: each group is a menu of its tools on the bar, and the pinned
  tools sit on the bar as buttons beside the menus. Each row in a menu has a
  pin too.

The two layouts share one list of pins, so a tool pinned in one is on the bar
in the other.

The tools are plain data: each has an `id`, `label`, `icon` and `onClick`, an
optional `note`, `on` (leave it out for an action, such as a camera move) and
`gate` (why it cannot work yet; it is dimmed, and its click still calls
`onClick`). A switch keeps its menu or panel open; an action closes it.
`@toolpath/viewer`'s `viewerToolGroups` gives the viewer's toolbar controls in
this shape.

Pick the layout each app opens in with `defaultLayout`, and its first pins with
`defaultPins`. To keep the layout or the pins, hold them yourself
with `layout` and `onLayoutChange`, or `pins` and `onPinsChange`; the dock saves
nothing. Children
go at the end of the bar. Put `ToolDock.LayoutToggle` among them, such as in a
settings menu, to let people switch layouts. A control of your own there can
read and set the layout with `ToolDock.useToolDock()`.

Every menu and panel from the bar opens 4px above it. A popup of your own
there can do the same with `ToolDock.useBarPopout()`: put its `trigger` ref on
the button, and its `anchor` and `sideOffset` on the popup. `useToolDock()`
also gives the bar.

The dock's focus ring is gray (`focus-visible:ring-zinc-300`), and
`LayoutToggle` has it too. Give a kit control of your own in a dock menu the
same ring, such as `<Combobox.Button className="ring-zinc-300 focus-visible:border-zinc-300" />`.

```tsx
import { Menu, ToolDock, type DockGroup } from '@toolpath/ui'

export const PartTools = ({ groups }: { groups: Array<DockGroup> }) => (
  <ToolDock groups={groups} defaultLayout="grouped" defaultPins={['section', 'measure']}>
    <Settings />
  </ToolDock>
)

const Settings = () => {
  const popout = ToolDock.useBarPopout<HTMLButtonElement>()
  return (
    <Menu>
      <Menu.Trigger>
        <button ref={popout.trigger}>…</button>
      </Menu.Trigger>
      <Menu.Popover
        side="top"
        anchor={popout.anchor}
        sideOffset={popout.sideOffset}
        className="dark"
      >
        Toolbar layout <ToolDock.LayoutToggle />
      </Menu.Popover>
    </Menu>
  )
}
```

The dock is dark in either theme. It floats over a 3D view, and a bar that
turned white with the page would be the brightest thing over the part. Its
menus and panels carry `dark` too, as they open outside the bar; give a popup
of your own there the `dark` class to match. Its tooltips are on the bar's own
plate: a bar button's opens 4px above the bar, and a row's in All tools 4px
above the row. Wrap a control of your own on the bar in `ToolDock.Tooltip` for
the same.

### Confirmations

Wrap the part of the application that opens confirmations in `Dialog.Provider`.
The hook must be called by a descendant of that provider.

```tsx
import { Button, Dialog } from '@toolpath/ui'

const RemoveButton = ({ onRemove }: { onRemove: () => void }) => {
  const { confirm } = Dialog.useDialog()

  const remove = async () => {
    const accepted = await confirm(
      <Dialog variant="danger">
        <Dialog.Title>Remove this part?</Dialog.Title>
        <Dialog.Message>This removes the part from your project.</Dialog.Message>
        <Dialog.Actions>
          <Dialog.Dismiss>Keep part</Dialog.Dismiss>
          <Dialog.Confirm>Remove part</Dialog.Confirm>
        </Dialog.Actions>
      </Dialog>,
    )
    if (accepted) {
      onRemove()
    }
  }

  return <Button onClick={remove}>Remove part</Button>
}

export const RemovePart = ({ onRemove }: { onRemove: () => void }) => (
  <Dialog.Provider>
    <RemoveButton onRemove={onRemove} />
  </Dialog.Provider>
)
```

`confirm` resolves to `true` on confirmation and `false` on dismissal, including
Escape. Await one confirmation before opening another; the provider has one active
confirmation slot. Supported Dialog variants are `danger` and `success`.

### Toasts and notifications

Both systems need their provider **and** a list to display messages. They have
separate managers and can be nested. This example uses Notification's description
for the visible message and Toast's title/description for a longer message.

```tsx
import { Button, Notification, Toast } from '@toolpath/ui'

const FeedbackButtons = () => {
  const notifications = Notification.useNotificationManager()
  const toasts = Toast.useToastManager()

  return (
    <div className="flex gap-2">
      <Button onClick={() => notifications.add({ description: 'Part saved.', variant: 'success' })}>
        Show notification
      </Button>
      <Button
        onClick={() => toasts.add({ title: 'Export ready', description: 'Your file is ready.' })}
      >
        Show toast
      </Button>
    </div>
  )
}

export const FeedbackExample = () => (
  <Notification.Provider>
    <Toast.Provider>
      <FeedbackButtons />
      <Notification.List />
      <Toast.List />
    </Toast.Provider>
  </Notification.Provider>
)
```

Manager `add` returns a message ID; retain it for `update` or `close`. Notification
variants are `info`, `warning`, `danger`, and `success`. Toast also supports custom
content through `data.content`. `timeout: 0` disables automatic dismissal;
`data.persistent: true` disables swipe dismissal. The standard toast still has
a close button.

### Alerts and empty states

`Alert` is a message that belongs to a place on the page, such as the head of a
panel, rather than a toast that comes and goes. The tone is in its border and icon;
its text stays neutral so it reads on every tint. Danger and warning alerts have
`role="alert"` and are announced at once; info and success have `role="status"`.
Pass `role` to override that. A `status` alert mounted with its text may not be
announced at all, since screen readers hear changes to a live region: keep it on the
page and change its text, or announce the message another way. `onDismiss` removes
the alert with its focused button, so the application decides where focus goes next.

```tsx
import { Alert, Button, EmptyState } from '@toolpath/ui'

export const SaveFailed = ({ retry }: { retry: () => void }) => (
  <Alert variant="danger" action={<Button onClick={retry}>Try again</Button>}>
    The plan was not saved: the revision is locked.
  </Alert>
)

export const NoQuotes = ({ create }: { create: () => void }) => (
  <EmptyState
    title="No quotes"
    description="Create your first quote to start estimating."
    action={<Button onClick={create}>New quote</Button>}
  />
)
```

`EmptyState` has no text of its own: give it a `title`, and a `description` unless
the page already explains the emptiness. Leave `action` out rather than disabling
it when there is nothing to do. `size="compact"` fits a panel; `headingLevel` sets
the title's heading level (2 by default) to fit the page's outline.

### Tables

Pass a header element and a function that renders each row. Start with
`virtualized={false}` for a small list; virtualization is enabled by default.

```tsx
import { Table } from '@toolpath/ui'

const parts = [
  { id: 'bracket', name: 'Bracket', quantity: 10 },
  { id: 'plate', name: 'Plate', quantity: 4 },
]

export const PartsTable = () => (
  <div className="h-64">
    <Table
      data={parts}
      virtualized={false}
      header={
        <Table.HeaderRow>
          <Table.HeaderCell sortKey="name">Part</Table.HeaderCell>
          <Table.HeaderCell sortKey="quantity">Quantity</Table.HeaderCell>
        </Table.HeaderRow>
      }
    >
      {(part) => (
        <Table.Row key={part.id}>
          <Table.Cell>{part.name}</Table.Cell>
          <Table.Cell>{part.quantity}</Table.Cell>
        </Table.Row>
      )}
    </Table>
  </div>
)
```

Use stable row IDs. Selection (`select` or `multiselect`) requires an `id` on every
record and uses `selectedRows` / `setSelectedRows`. `defaultSort` accepts a column
index, header `sortKey`, or `[key, 'asc' | 'desc']`; `onSortChange` reports sorting.
Give scrollable or virtualized tables an explicitly sized parent. Tree and grouped
modes cannot be combined. Column layout is stored in localStorage when you supply
a table `id`; use a distinct ID for each table layout.

### Tree groups

`TreeGroup` folds a group of rows under a header, for a list that lays out its own rows, a CSS
grid of editable cells say, rather than through `Table`'s grouped or tree modes. It draws and
names the group; the application holds whether it is expanded, remembers that if it wants to, and
leaves a collapsed group's rows out of its own keyboard model.

```tsx
import { TreeGroup, TreeGuide } from '@toolpath/ui'
import { useState } from 'react'

export const Assembly = ({ name, parts }: { name: string; parts: Array<string> }) => {
  const [expanded, setExpanded] = useState(true)
  return (
    <TreeGroup label={name} expanded={expanded} onExpandedChange={setExpanded}>
      <TreeGroup.Header className="flex items-center gap-2 px-2 py-2">
        <TreeGroup.Toggle />
        {name}
      </TreeGroup.Header>
      <TreeGroup.Items>
        {parts.map((part, index) => (
          <div key={part} className="flex min-h-10 items-start gap-2 px-2">
            <TreeGuide last={index === parts.length - 1} branchAt="1.25rem" />
            <span className="py-2.5">{part}</span>
          </div>
        ))}
      </TreeGroup.Items>
    </TreeGroup>
  )
}
```

- `TreeGroup`, `TreeGroup.Header` and `TreeGroup.Items` take the usual `div` props and a
  `ref`. A rule below the group closes it off from what follows; there is none above it, since
  the row or group before it already ends in one.
- `TreeGroup.Header` sets the header apart: a quiet ground and bolder text. Put the header's own
  cells in it.
- `TreeGroup.Toggle` is an `IconButton` caret, a 24px target by default, with
  `aria-expanded`, and `aria-controls` while the items are shown. It is named "Collapse …" or
  "Expand …" after the group's `label`. Given a `disabledReason`, it stays focusable but does
  nothing, is `aria-disabled`, and gives the reason as its description and as a tooltip on hover
  and focus.
- `TreeGroup.Items` is a `role="group"` named by `label`, rendered only while the group is
  expanded.
- `TreeGuide` is the guide down one item's row: a line the full
  height of the row and a branch across to the item at `branchAt`; `last` ends the line at
  the branch. It stretches to its row in a flex row; in a grid row, place it with `className`
  (`absolute inset-y-0 left-4` in a `relative` row).

### Resizable panels

```tsx
import { Panels } from '@toolpath/ui'

export const Workspace = () => (
  <Panels.Group orientation="horizontal" className="h-80">
    <Panels.Panel defaultSize="30%" minSize="160px">
      Part list
    </Panels.Panel>
    <Panels.Separator />
    <Panels.Panel>Part details</Panels.Panel>
  </Panels.Group>
)
```

Panels use the `react-resizable-panels` v4 API. Numeric sizes are pixels; use strings
such as `"30%"` for percentages. Collapsible panels show `Panels.Collapsed` at their
collapsed size. The `Panels` namespace also exposes layout persistence and
imperative ref hooks; use the installed types for their options.

### Routing and callouts

`Link` renders an anchor by default. `LinkProvider` accepts a `component` implementing
`LinkComponentProps`; for an application router, map its `href` to the router's
navigation prop and forward the anchor attributes and ref. Buttons with `asLink`,
breadcrumbs, and link-style tabs use the same provider.

Callouts have a stable `id`, `Callout.Trigger`, and `Callout.Content`. By default,
dismissal persists in localStorage, shared across apps
on the same origin. Use unique IDs, or set `rememberDismissed={false}` for local
component state. `useDismissedCallouts().reset(id)` clears a remembered dismissal;
`reset()` clears all remembered callouts for that origin. Its close button shows only
an ×; `Callout.Content`'s `closeLabel` names it ("Close" by default).

### Help popovers and tours

`HelpPopover` is a `?` button beside a control or label. It opens as the pointer
rests on it, and on click, Enter or Space (`openOnHover={false}` for click only).
Opened by a press, focus moves into the popup, so a link in it is reachable from the
keyboard; opened on hover it leaves focus alone.
Escape or a press elsewhere closes it and focus returns to the button. It is `lg`
by default, a mark big enough to find beside a label. Use it where a tooltip would be too long, or
where help must be reachable by keyboard and touch. `popupProps` spreads onto the
popup, for an application's own attributes.

```tsx
import { HelpPopover } from '@toolpath/ui'

export const RevisionHelp = () => (
  <HelpPopover label="About revisions">
    Each send makes a new revision. Older revisions are read-only.
  </HelpPopover>
)
```

`Tour` walks through controls already on screen, one step at a time, each step
anchored to the element its `anchor` function returns. It is controlled and
remembers nothing: the application opens it, holds `step`, and is told why it
closed: `done`, `skip` (Skip or Escape) or `anchor-lost`.

```tsx
import { Tour, type TourStep } from '@toolpath/ui'
import { useState } from 'react'

const steps: ReadonlyArray<TourStep> = [
  {
    id: 'add',
    anchor: () => document.getElementById('add-folder'),
    title: 'Add a folder',
    body: 'Folders group the faces machined from one direction.',
  },
  {
    id: 'apply',
    anchor: () => document.getElementById('apply'),
    title: 'Apply',
    body: 'Edits wait here until you apply them.',
    side: 'left',
  },
]

export const PlanTour = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [step, setStep] = useState(0)
  return (
    <Tour
      open={open}
      steps={steps}
      step={step}
      onStepChange={setStep}
      onClose={() => {
        setStep(0)
        onClose()
      }}
    />
  )
}
```

- Steps whose anchors are missing or not laid out (`display: none`) when it opens
  are left out of the count; a step whose anchor has gone since, before or while
  it shows, is skipped in the direction of travel, and with none left it closes as
  `anchor-lost`. The last step still on screen offers Done, which closes as `done`.
- Each step scrolls its anchor into view and moves focus to Next or Done; its title
  and text are a polite live region, said as the step changes. On close, focus goes
  to `finalFocus` if given, else back where it was.
- The popup is a non-modal dialog: a press elsewhere or focus moving away does not
  close it. Escape skips wherever focus is. With focus in the tour it is marked
  handled (`preventDefault`) and stopped, so the page's own Escape does not also
  act; with focus on the page, handlers on the page's elements (React's included)
  see it first.
- `labels` replaces its words: `back`, `next`, `done`, `skip`, `progress(n, m)`.
  One left out or undefined keeps the English word.

Help popover and tour popups carry a `data-tip` attribute, so a page's keyboard
handling can tell them apart from its own dialogs.

## DFM views

The DFM (design for manufacturing) views are here: the rules editor, the reach
chart and the feature panel. The rules and the checker they show are
[`@toolpath/dfm`](https://www.npmjs.com/package/@toolpath/dfm), which has no
React and no CSS; this package installs it. The theme above covers the views'
classes, so they need no stylesheet of their own.

### Rules editor

`RulesEditor` edits rules: a settings page, a dialog or a side panel. Each rule
is a row with its colour, its sentence — "Holes with L/D to top of part ≥ 8",
whose words are its fields — and a remove button. The rules are an input: the
app keeps them and passes them in with `onChange`, which gets the whole list.

```tsx
import { RulesEditor } from '@toolpath/ui'
import { MILLING_RULES } from '@toolpath/dfm'

;<RulesEditor
  rules={rules}
  onChange={setRules}
  units="mm"
  targets={[{ key: 'feature', label: 'Features', vocabulary: MILLING_RULES }]}
  notes
  fileActions
  llmPrompt
/>
```

- `targets` are the kinds of rule the editor holds, each with its
  `@toolpath/rules` vocabulary (`MILLING_RULES`, `TURNING_RULES`, or tool and
  operation vocabularies), as a section where there is more than one. A rule
  belongs to the target named by its `target`, or by `targetOf`.
- `palette` is the colours offered, in rank order: the standard palette where
  left out. A rule compares with a value or a range, as its vocabulary allows.
- `notes` adds a field to each rule for the shop's own words, which an app says
  in place of the sentence wherever the rule is named (`ruleWords`). An empty
  note shows the sentence, or `notes={(rule) => text}` the app's own, and a
  pencil shows on hover and focus.
- `renderLead` and `renderDetails` add the app's own fields to a rule (an on/off
  switch, a material list) and `detailsInline` keeps them on the rule's row;
  `createRule` gives a rule the editor makes those fields. `dimmed` greys a rule
  out, `header` and `actions` add to the top and the footer — a way back to the
  app's default rules, say — and `layout` is `panel` or `page`.
- `fileActions` adds Import… and Export for a rule-set file of every kind shown
  (an editor of one kind saves under its vocabulary's file name), and
  `llmPrompt` a button that copies a prompt for an LLM to write a set the import
  reads back. `CopyRulePrompt` is exported to place the same button elsewhere.
- Arrow keys walk the rules from anywhere in the editor.

#### Checking the rules against a part

Give the editor a `part` and each rule of a feature target shows how many of the
part's features break it, and opens to those features, identical holes gathered
into one row. A rule nothing breaks sinks and dims. Choosing a feature inspects
it, and pointing at one lets the app show it on the part.

```tsx
import { RulesEditor } from '@toolpath/ui'
import { checkPart, dfmFeatures, MILLING_RULES } from '@toolpath/dfm'

// From a part analysis: the Engine's report, and each feature's datasheet.
const features = dfmFeatures(report.features)
const check = checkPart(features, { sheets, datasheets, regionAreas }, rules)

;<RulesEditor
  rules={rules}
  onChange={setRules}
  units="mm"
  targets={[{ key: 'feature', label: 'Features', vocabulary: MILLING_RULES }]}
  part={{
    check, // null while the part is still being analysed
    features,
    sheets,
    selected: selectedTag,
    selectedGroup,
    onInspect: (tag, group) => inspect(tag, group),
    onHover: (hovered) => highlight(hovered),
  }}
/>
```

`sheets` is each feature's measurements, built with `featureSheet` from its
datasheet; `datasheets` is the datasheets as the API sent them, both by
lower-cased feature tag; `regionAreas` is each face's area by region index. A
new rule starts as "any size", flagging every feature of its type.

For turning rules, use `TURNING_RULES` as the vocabulary and the part's stretches
as `features`, with `sheets: {}`:

```tsx
import { TURNING_RULES, checkTurnedPart, turnedStretches } from '@toolpath/dfm'

// From a part analysis's `turning.features`.
const stretches = turnedStretches(report.turning.features)
const check = checkTurnedPart(stretches, rules)

;<RulesEditor
  rules={rules}
  onChange={setRules}
  units="mm"
  targets={[{ key: 'feature', label: 'Features', vocabulary: TURNING_RULES }]}
  part={{ check, features: stretches, sheets: {}, ...rest }}
/>
```

### Reach chart

`ReachChart` draws a feature's reach curve: the section through the part at the
feature's wall, to scale. The feature is on the left, in blue; the walls step up
on the right, with their heights and their distances from the feature written
on. Pointing at the walls reads the curve at that distance.

```tsx
import { ReachChart, ReachDrawing } from '@toolpath/ui'
import { featureProfile, readReachCurve } from '@toolpath/dfm'

const curve = readReachCurve(datasheet) // null where the feature has none
const feature = featureProfile(sheets[tag], featureType)

export const Reach = () =>
  curve ? <ReachChart curve={curve} units="mm" feature={feature} /> : null
```

`ReachChart` is as wide as its container. `ReachDrawing` is the same section
with a caption and a note on how to read it, for a larger window of its own.
Both stop drawing the curve half an inch past where the walls reach full
height; `ReachDrawing` says so in its note.

This is not the clearance overlay in `@toolpath/tool-drawing/clearance`: that
draws the walls beside a cutting tool, to show whether the tool fits. This
draws the walls alone.

### Feature panel

`FeaturePanel` is the card a click on the part opens: every feature the face
belongs to, then the details of the one being read. With several faces
shift-clicked, each face's candidates sit under a letter, above a table of
what each was read as. It fills what it is put in — where it sits, and
whether it can be dragged, is the app's — and the app decides what a click
means: which faces, which candidates in which order, which is read.

```tsx
import { FeatureDetails, FeaturePanel, storageFolds } from '@toolpath/ui'
import { brokenRules, featureMeasurements, featureProfile } from '@toolpath/dfm'

const folds = storageFolds(localStorage, 'toolpath.fold.')

export const Inspector = () => (
  <FeaturePanel
    faces={[{ region, rows, selected }]}
    active={0}
    onSelect={(tag) => setSelected(tag)}
    onHover={setHovered}
    onClose={close}
    folds={folds}
  >
    <FeatureDetails
      feature={feature}
      units="mm"
      directionColor={directionHex}
      profile={featureProfile(sheets[key], feature.featureType)}
      required={check.required.has(key)}
      onFrame={() => frame(feature.tag)}
      rules={brokenRules(check, feature.tag, 'mm')}
      measurements={{
        status: 'ready',
        value: featureMeasurements({ features, feature, sheets, units: 'mm' }),
      }}
      record={{ status: 'ready', value: records[key] ?? null }}
      PopOut={AppWindow}
      folds={folds}
    />
  </FeaturePanel>
)
```

The parts work alone too. An app with an inspect panel of its own puts
`CandidateList` and `FeatureDetails` in it and fills their slots with its own
controls — a folder in a row's `detail`, a Pin button in its `action`, Zoom to
in the details' `actions`, a folder badge in `status`.

A turned feature reads the same way: give `FeaturePanel`, `CandidateList` and
`FeatureDetails` `vocabulary={TURNING_RULES}` and a stretch from
`turnedStretches`, and the feature is named as a turned one — "OD groove from
both ends", "Machined from both ends" — with its considerations under
"Turning considerations". Milling is the default.

- **Rules broken** are `BrokenRule` rows: a colour, the rule in words (its note
  where it has one, else its sentence), the figure that broke it, and optionally the limit and a note on hover. `brokenRules`
  builds them from `@toolpath/dfm`'s check; an app with a checker of its own
  builds them from its hits.
- **Measurements** are `featureMeasurements` rows, each with how it was worked
  out behind an ⓘ. `inchMark` writes inches as `0.46"`.
- **Reach, the datasheet fields and the raw record** read the feature's
  `FeatureRecord`: its report entry and datasheet as the API sent them.
- **Reads take time.** `measurements` and `record` are `Loadable`. While
  `loading`, a section says what it is reading; on `error` it shows the app's
  message and a Retry, held until `retryAt`.
- **The look** differs where apps want it to: `look.rules`, `look.selected` and
  `look.muted`. Left out, it is the CAD viewer's.
- **Folds** are kept in the app's `FoldStore`; `storageFolds(storage, prefix)`
  builds one over a `Storage`, and a third argument, `{ shutAtFirst }`, names
  the sections that start shut until someone opens them. Without a store, a
  section remembers only while it is mounted.
- **Pop-outs** need `PopOut`, the app's window component: the panel decides
  what is open and fills it, and the app draws the frame. Define it at module
  level, and render it through a portal to the page's body: the panel's blur
  makes it the box a `fixed` window inside it would be placed in.
- **Keys:** Escape closes the panel and the arrow keys walk the candidates. On
  a `CandidateList` used alone, put `candidateListKeys` on whatever holds it.

### Combined body results

`BodyDfmResults` displays a `combineBodyChecks` summary from `@toolpath/dfm`.
Pass `tab="rules"` or `tab="features"`, `units`, and
`onInspect(bodyId, featureTag)`. The Rules tab lists every rule as the rules editor
does, with how many features break it in all bodies together, and opens into the
bodies that break it and then their features. The Features tab lists each body
with how many features of each kind it has and how many break a rule, as a dot
and count per colour, the worst first, and opens into its groups and then their
features, each marked with a dot in the worst colour it breaks. Every count and
dot is read aloud as its rules' words and counts (`Rules: 2 · Needs the long
drill`), never as a colour. A feature's `flags` are the rules it breaks, worst
first, each its palette colour and `ruleWords`. Pass `featureGroups` (each body's `BodyFeatureGroup`s, by id) for an
application's own kinds of feature, colours and measurements; a body without
them is grouped by feature type. Pass `vocabulary` (`TURNING_RULES` for turned
parts; milling by default) to name rules and features as the other DFM views do.
Optional `onHover(bodyId, featureTag | null)`, `onHoverRule(ruleId | null, bodyId | null)`,
`onHoverFeatures(focus | null)` and `onRetry(bodyId)` connect the rows to an
application's viewer and retries; the hover callbacks are called as the pointer
moves, may repeat a value, and are cleared when the results unmount.
`bodyColors` puts each body's colour beside its name. Pending and failed checks
remain explicit alongside available results; the application owns analysis and
selection.

## Troubleshooting

| Symptom                                       | Check                                                                                                                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Components are unstyled                       | Ensure Tailwind v4 processes the stylesheet, both CSS imports are present, and the compiled stylesheet is loaded. Importing the JS alone does not load CSS. |
| A popup stays light in a dark page            | Put `dark` on `<html>`, so portaled content inherits it too.                                                                                                |
| Fonts look different                          | Load the font files yourself; the theme only declares family names and fallbacks.                                                                           |
| A feedback hook throws, or no message appears | Call the hook below its matching provider and render that system's `List`.                                                                                  |
| A form does not submit                        | Set `type="submit"`, and put submission logic on the form's `onSubmit` rather than the Button's `onClick`.                                                  |
| A loading button can still be activated       | Set `disabled` as well as `isLoading`.                                                                                                                      |
| An import cannot be resolved                  | Use root exports; icons, `ListItem`, and unit preference helpers are not exported by this package.                                                          |

## Working on this package

From the repository root, using its pinned toolchain:

```sh
pnpm --filter @toolpath/ui build
pnpm --filter @toolpath/ui check-types
pnpm --filter @toolpath/ui test
pnpm test:ui-package
```

The package test command builds first. `test:ui-package` checks that the tarball
contains JavaScript, declarations, the theme, and the component source Tailwind
scans. When changing packaging or styling, also try a packed install in a consumer;
workspace resolution can hide missing files or dependencies.

Keep usage examples consistent with the public exports. Components and their
helpers belong here; shared application logic belongs in `@toolpath/app-support`.
See the [changelog](https://github.com/toolpath/ui-packages/blob/main/packages/ui/CHANGELOG.md)
for published changes.

This repository is generated from a private monorepo, so it does not take pull
requests. Bug reports and feature requests are welcome as
[issues](https://github.com/toolpath/ui-packages/issues).

## License

[MIT](https://github.com/toolpath/ui-packages/blob/main/packages/ui/LICENSE).
