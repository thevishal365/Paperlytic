# Paperlytic design system

Paperlytic is a research index. Keep search, paper titles, source metadata and saved papers easy to scan. Use an editorial hierarchy and labeled actions. Describe the metadata and schedule with the precision expected in research.

## Foundations

The Tailwind 4 theme maps semantic utilities to OKLCH variables in `src/styles.css`.

| Token            | Role                                             | Approximate light color |
| ---------------- | ------------------------------------------------ | ----------------------- |
| Background       | Cool paper canvas                                | #F5F7FC                 |
| Card and popover | Paper rows, header, dialogs and account surfaces | #FFFFFF                 |
| Foreground       | Title and body ink                               | #17253A                 |
| Primary and ring | Links, selected controls and focus               | #324DB5                 |
| Muted foreground | Journal, date and supporting copy                | #536179                 |
| Accent           | Selected subject and active navigation fill      | #E3ECFF                 |
| Border           | Row and surface separators                       | #DFE5EF                 |
| Input            | Boundary for outlined controls                   | #7A879C                 |
| Destructive      | Failure text and icons                           | #A92D37                 |

Use Rubik for interface and body copy and Georgia for editorial titles. Rubik is served locally in weights 400, 500 and 600. Georgia comes from the platform and falls back to a serif. Page titles use a fluid 36–56px range. Section headings use 20–24px, paper titles 18–20px, body text 16–17px, and metadata 13–14px. Keep title and journal text fully visible. Identifiers wrap anywhere if necessary.

Use a 4px spacing base, with 12–24px row and control spacing and 32–48px section spacing. Standard control corners are 6–8px and grouped surfaces use 10–12px. Keep rows flat and use dividers for grouping. Reserve elevation for overlays. Use 16–20px Lucide icons for navigation and recognizable actions. Hide decorative icons from assistive technology.

The application canvas is capped at 1200px. Editorial prose uses a 72ch reading column. At 1024px and above, the discovery page uses a 224px subject rail, 40px gutter and flexible research column. Below 1024px, subjects open in a dialog. Below 768px, four primary destinations move into a safe-area-aware bottom bar and content gets clearance for that bar. At narrow widths, row actions flow below the metadata.

### Brand identity

The approved mark is a white (`#FFFFFF`) P monogram on primary blue (`#324DB5`). The header pairs the 34 × 34 px mark with the Paperlytic wordmark in Rubik 600 and foreground ink (`#17253A`). The header, README, and browser use the same vector master. [Approved SVG](public/favicon.svg)

The raster variants use the same mark. Browser fallbacks are 16 × 16 and 32 × 32 PNGs and a multi-resolution ICO with 16, 32, and 48 px frames. The 180 × 180 Apple touch icon also supplies the logo in structured data. [Apple touch icon](public/apple-touch-icon.png)

## Patterns

- **Navigation.** Exact-route `aria-current` and a visible selected treatment. A skip link targets the shared main landmark. About explains the data source, ingestion process, and feed controls.
- **Buttons.** Use a filled primary action for the strongest task, outlined controls for secondary actions and ghost buttons for compact utility actions. Primary interactions use a 44px target.
- **Search.** Use a persistent title/journal label, a 16px input, a clear button, and a submit action. Typing takes control from subject shortcuts. A subject instantly runs the corresponding title/journal query. All papers resets both.
- **Paper rows.** Place the title and journal first, then the Crossref record date and DOI. Group rows with separators. Use a publisher action only for a structurally valid DOI. Bookmarks use a filled icon and pressed state. Reserve badges for meaningful states such as email verification.
- **Feedback.** Static skeletons echo the paper layout. Announce loading and completion without repeating the result list. Empty states include a relevant next action. Errors describe the affected operation and offer a retry where possible. Existing rows remain available during pagination and a background refresh failure.
- **Focus and motion.** Use a two-pixel blue outline with offset. Preserve the native focus order and dialog restoration. Motion is limited to short control color changes. Respect reduced motion and keep papers visible while the interface updates.
- **Accessibility.** Target WCAG 2.2 AA, including text and control contrast, logical headings, named controls, non-color status indicators, keyboard operation and narrow reflow. See the [QA notes](docs/qa/phase-1/README.md) for the verification scope.

The application uses the light theme. Existing dark tokens have no product theme control.
