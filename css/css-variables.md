# CSS variables

[docstyle.css](../docstyle.css) and [iotstyle.css](../iotstyle.css) share 66
custom properties with identical defaults. The documentation stylesheet adds 9
properties for code blocks and Markdown alerts.

Most properties are defined on `:root` and inherit into page elements. The tables
describe the effective defaults without page overrides; **unused** means there
is no styling consumer. `light-dark()` selects a value using the active color
scheme; both stylesheets enable `color-scheme: light dark`.

## Customizing

Load one stylesheet and place overrides after it:

```html
<link rel="stylesheet" href="/docstyle.css">
<style>
  :root {
    --main-width: 48em;
    --layout-padding: 0.75em;
    --card-gap: 12px;
    --focus: #14b8a6;
  }
</style>
```

Local declarations, such as those on `.card-container.horizontal`, take
precedence over inherited root values.

## Shared variables

### Colors and status

| Variable                                              | Default                                              | Effect                                                                    |
| ----------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------- |
| `--back`                                              | `light-dark(hsl(220deg 2% 85%), hsl(220deg 2% 15%))` | Page background.                                                          |
| `--color`                                             | `light-dark(hsl(220deg 0 10%), hsl(220deg 0 90%))`   | Page text, input borders, info-box borders and display text.              |
| `--link-color`, `--link-color-hover`                  | `#3A5280`, `#14B8A6`                                 | Normal and hovered links.                                                 |
| `--disabled`                                          | `gray`                                               | Disabled button backgrounds/borders and disabled option text.             |
| `--brand-connect`                                     | `#00cc00`                                            | Fill of `.connect` shapes inside `svg.button`.                            |
| `--brand-color`                                       | `hsl(var(--hue) 80% 30%)`                            | Border color for `.ux-levelbar`.                                          |
| `--focus`                                             | `hsl(220, 50%, 50%)`                                 | Focus-ring box-shadow color.                                              |
| `--success-hue`                                       | `150deg`                                             | Hue used to derive success colors.                                        |
| `--warning-hue`                                       | `36deg`                                              | Hue used to derive warning colors.                                        |
| `--error-hue`                                         | `0deg`                                               | Hue used to derive error colors.                                          |
| `--success-back`, `--warning-back`, `--error-back`    | Corresponding hue, `90%` saturation, `75%` lightness | Backgrounds for `.success`/`.valid`, `.warning`/`.invalid`, and `.error`. |
| `--success-line`, `--warning-line`, `--error-line`    | Corresponding hue, `90%` saturation, `40%` lightness | Borders for the corresponding status classes.                             |
| `--success-color`, `--warning-color`, `--error-color` | `black`                                              | Text for the corresponding status classes.                                |


Semantic colors for NOTE, TIP, IMPORTANT, WARNING and CAUTION Info boxes and Markdown
alerts are derived from the status hues. The CSS and HTML geneerated for the GitHub
extension is supported by this style definitions.

The generated HTML for a note alert is:

`markdown-alert` defines the layout while `markdown-alert-note` defines the coloring.

``` html
<div class="markdown-alert markdown-alert-note">
  <p class="markdown-alert-title">
    <svg class="octicon octicon-info mr-2" …>…</svg>Note
  </p>
  <p>Useful information.</p>
</div>
```

The `--success-*` tokens are used for `.success` and `.valid` classes, `--warning-*` for
`.warning` and `.invalid`, and `--error-*` for `.error`. The `--note-hue`,
`--important-hue`, `--caution-hue` and `--question-hue` tokens are used only in^

> [!NOTE]
> Background information people should see, even when skimming.
> [!TIP]
> An optional shortcut or a better way to do something.
> [!IMPORTANT]
> Something people must know or do to succeed.
> [!WARNING]
> Something that needs attention right now to avoid problems.
> [!CAUTION]
> A risky action, like one that deletes data or can't be undone.
>
>
### Spacing and controls

| Variable                                          | Default                           | Effect                                                                                                          |
| ------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `--gap`                                           | `1em`                             | Base used to calculate `--text-gap`; not directly applied as layout spacing.                                    |
| `--text-gap`                                      | `calc(var(--gap) / 2)`            | Flex gap inside inputs, buttons and labels.                                                                     |
| `--input-padding-block`, `--input-padding-inline` | `0.5rem` each                     | Vertical/horizontal input and button padding; also affects label alignment and pill geometry.                   |
| `--input-border-width`                            | `2px`                             | Input/button border width; also affects checkbox/radio alignment and pill geometry.                             |
| `--text-spacing`                                  | `0.5rem`                          | Dialog heading and card-footer button spacing; also document text/code spacing in the documentation stylesheet. |
| `--transition`                                    | `0.3s ease`                       | Sliding-menu and wide-screen page-padding transition timing.                                                    |
| `--layout-gap`                                    | `1em`                             | Separation between site header, navbar, sidebar and footer.                                                     |
| `--layout-padding`                                | `0.5em`                           | Site section and info-box padding; navbar spacing and default menu padding.                                     |
| `--layout-padding-l`                              | `calc(var(--layout-padding) * 4)` | Unused larger-padding token.                                                                                    |
| `--border-radius`                                 | `0.5em`                           | Corners of info boxes, buttons, inputs and selects.                                                             |
| `--border-radius-s`, `--border-radius-l`          | `0.25em`, `1em`                   | Unused small/large corner tokens.                                                                               |


### Site layout and menu

| Variable                               | Default                                                | Effect                                                                                         |
| -------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `--sidebar-width`                      | `14em`                                                 | Sidebar width.                                                                                 |
| `--header-back`, `--header-color`      | `var(--back)`, `var(--color)`                          | Header background and text colors.                                                             |
| `--main-back`                          | `light-dark(hsl(220deg 0 90%), hsl(220deg 0 10%))`     | Main, sidebar and footer backgrounds; also documentation blockquote/alert backgrounds.         |
| `--main-color`                         | `var(--color)`                                         | Main, sidebar and footer text.                                                                 |
| `--main-width`                         | `42em`                                                 | Single-column `.sitelayout` width; sidebar layouts and `.fillscreen` use fixed widths instead. |
| `--navbar-back`, `--navbar-back-hover` | `hsl(220, 80%, 30%)`, `hsl(220, 80%, 50%)`             | Navbar background and hovered link/image/SVG backgrounds.                                      |
| `--navbar-color`                       | `white`                                                | Navbar text, links and icons.                                                                  |
| `--footer-back`, `--footer-color`      | `var(--back)`, `var(--color)`                          | Unused; footer rules use the main colors instead.                                              |
| `--menu-back`, `--menu-color`          | `light-dark(white, black)`, `light-dark(black, white)` | Menu background and text/border colors.                                                        |
| `--menu-top`                           | `0`                                                    | Unused; menu position is fixed at `top: 6.2rem`.                                               |
| `--menu-width`                         | `14em`                                                 | Menu width, hidden slide offset and wide-screen page padding.                                  |
| `--menu-padding`                       | `var(--layout-padding)`                                | Menu internal padding.                                                                         |
| `--dropshadow`                         | `rgb(0 0 0 / 40%) 4px 4px 12px 0`                      | Hover shadow on header links and shadow on `.card.shadow`.                                     |


### Cards and grid tokens

| Variable                            | Default                                     | Effect                                                                  |
| ----------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------- |
| `--card-width`, `--card-height`     | `280px`, `320px`                            | Card dimensions and calculated `.wide`/`.small` sizes.                  |
| `--card-gap`                        | `16px`                                      | Card-container gap; also used in wide/small size calculations.          |
| `--card-back`                       | `light-dark(white, black)`                  | Card and image-card backgrounds.                                        |
| `--card-color`                      | `var(--main-color)`                         | Unused by card CSS; read/write by the color-picker demo only.           |
| `--card-head`, `--card-head-active` | `hsl(220deg 20% 80%)`, `hsl(220, 80%, 80%)` | Normal and active card-header backgrounds.                              |
| `--card-border`                     | `none`                                      | Card border; printing overrides it with a `1px` border using `--color`. |
| `--card-padding`                    | `0.5em`                                     | Header, body and footer padding; header sizing and icon spacing.        |
| `--card-image-size`                 | `120px`                                     | Leading card image/SVG height, or width in horizontal containers.       |
| `--card-icon-size`                  | `2.75em`                                    | Header icon height and minimum header-height calculation.               |
| `--card-radius`                     | `1em`                                       | Card corners.                                                           |
| `--grid-width`, `--grid-gap`        | `20ch`, `1ch`                               | Unused grid width/gap tokens.                                           |

`.card-container.horizontal` overrides width/height to `100%`/`7.2rem`;
`.card-container.col365` overrides width/gap to `365px`/`10px`. The `.col280` and
`.col365` container widths and breakpoints are hard-coded, not derived from these
variables.

## Source code styling

Use inline `code` for short snippets and code blocks for longer sections. The
`--code-text` and `--code-back` variables style inline code; the `--codeblock-*`
variables style code blocks. `--code-hue` supplies their shared hue.

| Variable             | Current default                                                               | Effect                                                                            |
| -------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `--code-hue`         | `48deg`                                                                        | Hue for inline-code backgrounds, dark-mode text, and code-block backgrounds.     |
| `--code-text`        | `light-dark(hsl(49, 60%, 20%), hsl(var(--code-hue) 60 80%))`                   | Text color for inline code.                                                       |
| `--code-back`        | `light-dark(hsl(var(--code-hue) 60 90%), hsl(var(--code-hue) 60 10%))`         | Background color for inline code.                                                 |
| `--codeblock-text`   | `black`                                                                        | Text color for code blocks.                                                       |
| `--codeblock-back`   | `hsl(var(--code-hue) 40% 90%)`                                                 | Background color for code blocks.                                                |
| `--codeblock-border` | `1px solid var(--code-text)`                                                   | Border around code blocks, including the print border.                           |
| `--codeblock-radius` | `var(--text-spacing)`                                                          | Code-block corners and left accent-border width.                                 |

## Documentation-only variables

These properties and their consumers occur only in [docstyle.css](../docstyle.css).

| Variable          | Default              | Effect                                |
| ----------------- | -------------------- | ------------------------------------- |
| `--tip-hue`       | `var(--success-hue)` | Tip-alert border hue.                 |
| `--note-hue`      | `240deg`             | Note-alert border hue.                |
| `--important-hue` | `261deg`             | Important-alert border hue.           |
| `--caution-hue`   | `var(--error-hue)`   | Caution-alert border/background hue.  |
| `--question-hue`  | `var(--caution-hue)` | Question-alert border/background hue. |

## Appendix: usage and redundancy audit

### Unused variables

Static searches covered both stylesheets and tracked CSS, SFC, HTML, JavaScript
and TypeScript sources, including `var()` references, CSSOM access and `cssvar`
attributes. Markdown, source maps and dependencies were excluded. External pages
or dynamically constructed names may still use these tokens.

The following properties have no source consumers:

| In               | Variables                    | Finding                          |
| ---------------- | ---------------------------- | -------------------------------- |
| Both stylesheets | `--menu-top`                 | Menu uses a literal `top` value. |
| Both stylesheets | `--grid-width`, `--grid-gap` | No grid rule reads these values. |

Additionally, `--card-color` has no `var()` styling consumer, but
[test-color.htm](../test/test-color.htm) reads and updates it through
`<u-color cssvar="card-color">`. It is therefore not completely unreferenced;
changing it does not change card text styling.

### Redundant declarations and equal defaults

* Equal defaults are **not automatically redundant variables**: `--menu-width`
  and `--sidebar-width` (`14em`), `--card-back` and `--menu-back`
  (`light-dark(white, black)`), the three status text colors (`black`), and
  `--input-padding-block`, `--input-padding-inline`, `--text-spacing` (`0.5rem`)
  control independent roles. Likewise, aliases such as `--main-color` retain a
  useful separate override point. No differently named live tokens were found
  to be safely interchangeable merely because their defaults match.

The header and documentation alert variables listed above are valid and
connected to their styling consumers.
