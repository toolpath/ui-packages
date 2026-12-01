# Toolpath Icons

`@toolpath/icons` is a set of React icons for cutting tools (drills, end mills, taps…) and for the
feature types the Toolpath Engine reports (holes, pockets, walls, T-slots…). Each icon is one
component, sized and coloured by its props or by a context.

## Install

```sh
npm install @toolpath/icons
```

React 19 is its one peer dependency. It has no runtime dependencies.

## Use

```tsx
import { DrillIcon, EndmillIcon } from '@toolpath/icons'

export const Tools = () => (
  <>
    <DrillIcon />
    <EndmillIcon size={24} color="slateblue" />
    <EndmillIcon size="2em" mirrored alt="End mill" />
  </>
)
```

| Icon              | Tool                            |
| ----------------- | ------------------------------- |
| `DrillIcon`       | Drill, spot drill               |
| `EndmillIcon`     | End mill: flat, ball, bull nose |
| `FacemillIcon`    | Face mill                       |
| `ChamferMillIcon` | Chamfer mill                    |
| `TapIcon`         | Tap                             |

### Feature types

One icon per feature type: `BlindHoleIcon`, `ThroughHoleIcon`, `FilletedHoleIcon`,
`PocketIcon`, `OpenPocketIcon`, `ThroughPocketIcon`, `FilletedPocketIcon`, `WallIcon`, `BossIcon`,
`FilletedBossIcon`, `CircularWallIcon`, `FaceIcon`, `ProfileIcon`, `ChamferIcon`,
`SlantedFaceIcon`, `SinkIcon`, `TslotIcon`, `FilletedTslotIcon`, `DovetailIcon`,
`InnerFilletIcon`, `OuterFilletIcon`, `ContourSurfaceIcon`, and `OtherFeatureIcon` for anything
else.

```tsx
import { BlindHoleIcon, PocketIcon } from '@toolpath/icons'

export const Features = () => (
  <>
    <BlindHoleIcon size={24} color="slateblue" alt="Blind hole" />
    <PocketIcon />
  </>
)
```

## Props

Every icon takes these props, and any other prop an `<svg>` takes (`className`, `style`,
`aria-label`, `onClick`, `ref`…), which it passes on.

| Prop       | Default        | What it does                                               |
| ---------- | -------------- | ---------------------------------------------------------- |
| `size`     | `1em`          | Width and height: a number of pixels or any CSS length.    |
| `color`    | `currentColor` | Fill colour, so by default the icon takes the text colour. |
| `mirrored` | `false`        | Flips the icon horizontally.                               |
| `alt`      | —              | Accessible text, rendered as the icon's `<title>`.         |

## Defaults for a whole tree

Set defaults for every icon below a provider with `IconContext`. An icon's own props win.

```tsx
import { IconContext } from '@toolpath/icons'

export const Toolbar = ({ children }) => (
  <IconContext value={{ size: 20, color: 'gray' }}>{children}</IconContext>
)
```

## Server components

Context needs a client component. For React Server Components, import from `@toolpath/icons/ssr`:
the same icons, which read no context.

```tsx
import { DrillIcon } from '@toolpath/icons/ssr'
```

## Types

`IconProps` is the props above, and `Icon` the type of every icon component.
