# Entiti OnePrompt Design System

Entiti OnePrompt is a compact, dark, cinematic production dashboard for a Chrome side panel. It borrows discipline from developer tools and creative production software without copying any existing brand: cinematic contrast, clear workflow status, compact controls, and precise spacing.

## Visual Direction

- Dark cinematic production dashboard, optimized for repeated TVC prompt work.
- Compact Chrome extension side panel first; every surface must work at narrow widths.
- Pipeline clarity over decoration: the user should always know the current step and next action.
- Minimal tabs: Project, Images, Flow, Clips, Export, Settings.
- No heavy glassmorphism, decorative orbs, or loud novelty palettes.
- Vietnamese-first UI. English appears only inside Flow-ready prompt content when required.
- The UI must never imply an automation finished unless the user confirms it or a local result exists.

## Color Tokens

```css
--background: #050505;
--panel: #0D0D0D;
--card: #151515;
--cardHover: #1E1E1E;
--border: rgba(255,255,255,0.10);
--textPrimary: rgba(255,255,255,0.92);
--textSecondary: rgba(255,255,255,0.62);
--textMuted: rgba(255,255,255,0.42);
--accent: #B8FF2C;
--success: #22C55E;
--warning: #FACC15;
--error: #EF4444;
```

## Typography

- System sans / Inter-like for all UI.
- Mono for project IDs, URLs, clip statuses, exported technical notes, and prompt metadata.
- Headlines are strong but small enough for side panel density.
- Prompt blocks use readable line height, mono fallback, and copy-first layout.

## Spacing And Shape

- Base spacing: 4px grid. Frequent values: 8, 12, 16, 20.
- Cards use 8px radius or less.
- Controls use 6px radius, clear focus ring, and no exaggerated shadows.
- Dense dashboard sections are preferred over large marketing cards.

## Components

- `Button`: primary accent, secondary dark, danger red, ghost quiet. Disabled state must explain why nearby.
- `Card`: single framed surface for grouped production content.
- `StatusChip`: required for every important step. Uses status color plus concise label.
- `PromptBox`: copy-first, readable, never auto-submits.
- `StepCard`: shows status, next action, and manual fallback.
- `WarningBox`: compact, direct risk guidance.
- `AssetUploader`: file input plus preview and linked asset metadata.
- `ClipCard`: clip status, reference asset requirements, Flow prompt actions.
- `FlowProjectCard`: saved URL, confidence, open/change/clear actions.
- `EmptyState`: short explanation plus one next action.

## Product Rules

- Every important step must have a status chip.
- Every destructive action must ask confirmation.
- Every automation action must have manual fallback.
- Never say "Generated" unless user marks generated or a result file exists.
- Never say "Uploaded to Flow" unless upload is confirmed.
- Auto-click Generate is disabled in MVP.
- Manual fallback copy must be visible wherever automation touches external tools.
