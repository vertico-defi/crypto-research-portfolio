# RegimeMoE Research Lab Design System

## Intent

Premium editorial fintech × modern AI research lab. The system separates
reader-facing learning surfaces from restrained technical evidence surfaces.

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#0b1526` | Navigation, diagrams, high-contrast technical areas |
| `--paper` | `#f6f2e9` | Primary editorial surface |
| `--paper-strong` | `#fffdf8` | Raised reading and tool surfaces |
| `--slate` | `#3e4b5d` | Body copy |
| `--blue` | `#1d5eea` | Router and primary interaction |
| `--teal` | `#007d79` | Positive interaction and tool output |
| `--amber` | `#a66400` | Research in progress / uncertainty |
| `--coral` | `#b23b35` | Warnings only |
| `--space-*` | `0.5rem` to `6rem` | Consistent vertical rhythm |
| `--radius-*` | `0.5rem`, `1rem`, `1.5rem` | Purposeful grouping only |
| `--shadow-*` | restrained layered shadows | Editorial depth, not glass effects |

## Typography

- Headings: `Iowan Old Style`, `Palatino Linotype`, `Book Antiqua`, Georgia,
  serif. A polished local system serif avoids a remote font dependency.
- Body/interface: `Inter`, `Aptos`, `Segoe UI`, system-ui, sans-serif.
- Reading measure: `68ch` maximum. Compact UI never uses hero-scale type.
- Headline tracking is normal; responsive sizes use `clamp()` rather than
  viewport-only font sizing.

## Interaction and accessibility

- Visible 3px focus outline in teal/blue contrast.
- Semantic buttons and labels for all local controls.
- Reduced-motion users receive static diagrams and instant state changes.
- All icon-like SVGs have a text label, `aria-hidden`, or meaningful title.
- No hover-only content; mobile navigation is an explicit disclosure control.

## Components

`Hero`, `SectionHeader`, `EditorialCard`, `ArticleCard`, `ToolCard`,
`ProductPreview`, `EvidenceLadder`, `ResearchStage`, `MoERouterExplainer`,
`ExpertCard`, `MethodologyDiagram`, `KeyTakeaways`, `ReferenceList`,
`TableOfContents`, `Callout`, `EquationBlock`, `DefinitionTooltip`, `CTAGroup`,
`Footer`, and `MobileNavigation` are static-generator component helpers.

## Motion

Router paths use a restrained line-dash animation only to aid comprehension.
All motion is disabled under `prefers-reduced-motion: reduce`.
