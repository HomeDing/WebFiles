# Style Toolkit

This folder contains the modules of the style toolkit used for the micro frontends of
the iot devices and the style for the documents based on the scss formats and compiled
into plain css files.

The implementation follows the semantic CSS framework design but contains also some
component based rules. Any valid HTML should at least look fine without using any class
definitions.

For file responsibilities, control styling conventions, and build commands, see  
[CSS implementation instructions](./.github/instructions/css.instructions.md).

The modules can be combined into a single css file by including the required modules for
the use-case. This is done in the scss files in the root of the project.

| Assembly | Modules |
| -------- | ------- |
| `docstyle.css` | `base`, `page`, `card`, `doc`, `code`, `table`, `iot`, `form` |
| `iotstyle.css` | `base`, `page`, `card`, `iot`, `table`, `form` |

The `docstyle` is created for text-heavy pages.  It is a variant that supports flowing content in the main sections for
writing the documentation and blogs.

Compiling the modules into a StyleSheet is done by using the sass compiler:

`sass docstyle.scss:docstyle.css --style=compressed`

The npm build tasks support compiling and watching for dev purpose.


## Base Module{#identifier cssselector}

The base module is implemented in `base.scss` implements the basic css rules used in any of the cases.

* html base settings (reset)
* basic text spacing (h1)
* base colors
* semantic colors

The sizing and coloring implementation is detailled below.


## Page Module

The base module is implemented in `base.scss` implements a page-level responsive layout system used in all the cases. It is activated by
using the `sitelayout` class on the body element.

The layout system can be used for the full-page boards of iot devices but also for the document style web sites.

It defines the following (partially optional) page-level areas:

`<header>` -— This area is the place to put the web site logo and top level navigations.

`<nav class='navbar'>` -— This optional area is the place to add clickable items to start functionality other than navigation like controlling page level processes.

`<nav class='menu'>` -— This optional area is made to provide more detailled navigation within the domain. This may be the

`<main>` -— This area is made for a comfortable reading experience and has enough space for good reading as well as horizontal cards.

`<nav class='sidebar'>` -— This optional area is made to provide more detailled navigation within the domain. This may be the

`<footer>` -— This optional area exists for web site references like copyright and legal statements.


## Form Module

The form module is implemented in `form.scss`. It contains shared rules for native form elements and form layouts:

* buttons and `.button` variants
* labels, inputs, selects, and outputs
* checkbox, radio, range, band, and pill controls
* `.btn-group`, `.form-grid`, `.form-inline`, and `.form-actions`
* native dialogs and their close controls

The module is included by both `doc.scss` and `iot.scss`. Runtime control values belong in `base.scss`.


## Doc Module

The doc module is implemented in `doc.scss` implements css rules used for document formatting.

* general text containers
* table formatting
* links formatting
* mark links to external sites
* code formatting

Tables:

Cards:
  .imgcard // picture with 4:3 ratio + text

Images for markdown documentation with widths:

like `![Image text](/boards/photo.jpg "w600")`

like `![Image text](/boards/photo.jpg){style=width:600px}`

* img[title='w200'] { width: 200px; }
* img[title='w400'] { width: 400px; }
* img[title='w600'] { width: 600px; }

* img{title='w600'} { width: 600px; }

.warning {
  padding: 0.2rem;
  border-radius: 0.4rem;
}

@print rules for printing without background


## iot.scss

// <nav> is a vertical menu that can slide in and out by using some scripting.
// <nav> is used together with <main> for content
// `inpage` class: nav is beside main content, not overlap
// open class: nav is visible, maybe main needs to shift


## doc module


## See also

<https://every-layout.dev/layouts/stack/>


## Menu

The menu appears on the left side of the page and operates independently from the `sitelayout` class-based page layout.

Since many implementations must work in space-constrained environments, the menu can either overlay the main content or appear beside it, depending on available space.

The show/hide mechanism is implemented using CSS-only with the modern popover feature (available since 2024). No JavaScript is required. CSS rules and attributes control the menu's display behavior, while opening and closing animations are handled through CSS transitions.


### Menu Area

Any block-level element (typically `<div>` or `<nav>`) can serve as the menu area. It must:

* Have the class `menu`
* Have a unique ID
* Include the `popover` attribute

``` html
<nav popover='auto' id='my-menu' class='menu'>
  <!-- menu content -->
  <a href="...">...</a>
  <a href="...">...</a>
</nav>
```


### Menu Button

A button to toggle the menu typically resides in the navbar area. A `<button>` element is required as the CSS popover mechanism only works with buttons.

``` html
<button id="menu" popovertarget="my-menu">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <path fill="white" d="M0 8h48v6H0zm0 13h48v6H0zm0 13h48v6H0z" />
  </svg>
</button>
```

The button's ID is necessary to hide it when there's sufficient space to display the menu permanently.


### Menu CSS

The CSS implementation defines parameters for the menu's display behavior. By default, the menu is shifted left, out of view. The `popover-open` rule, automatically triggered by the popover mechanism, shifts the menu into view.

When sufficient page width is available:

* The entire HTML body shifts right by the menu's width
* The menu becomes permanently visible
* The menu button in the navbar is hidden


``` CSS
.menu {
  position: absolute;
  display: block;
  border: var(--menu-border);
  border-radius: var(--menu-radius);
  box-shadow: var(--menu-shadow);
  background-color: var(--menu-back);
  color: var(--menu-color);
  width: var(--menu-width);
  min-height: 360px;
  z-index: 1;
  top: var(--menu-top);
  left: 0;
  transition: all var(--transition);
  padding: var(--menu-padding);
  margin: 0;
  transform: translateX(calc(0px - var(--menu-width)));

  &:popover-open {
    transform: translateX(0);
  }

  &::backdrop {
    background-color: rgb(200 200 200 / 70%);
  }

  a,
  a:hover {
    text-decoration: none;
  }
}

@media (width > 1200px) {
  .menu {
    transform: translateX(0px);
  }
  
  
  :root {
    padding-left: var(--menu-width);
    transition: padding-left var(--transition);
  }

  button[popovertarget] {
    display: none;
  }
}  
```


### Menu JavaScript

none.


## Size matters

When designing HTML areas for reading text, it's important to consider both the width of
the text container and the text size to ensure readability and a comfortable reading
experience.

`Width` —- A line length of 50-75 characters per line, including spaces is considered
for a good reading. The standard width of the main area is therefore set to 42em ~ 672px
including some padding resulting in about 80 characters. This size also is usable on
almost all mobile devices.

`Font Size` -— The text resolution that is defined by the default font-size on a device
is not changed. All font-sizes of the text containing elements are implemented by
relative factors or are based on the rem units. The line-height is set to 1.2 for all
text.


## Color matters

Unlike sizing properties, colors can be defined using CSS variables exclusively, as they
don't affect element dimensions, positioning, or sizes. This approach enhances the
reusability of the style toolkit and enables easy customization of the color scheme.

The color scheme is based on the light and dark modes, which can be toggled by
the user or automatically based on the user's preferences.

Visual containers in this framework are: `main`, `menu`, `sidebar`, `header`, `footer`, `card`, `info-box`. They use css variables for customization of their visual properties using the following suffixes:

* `-back`   -- background color for the visual container.
* `-color`  -- text color for the visual container.
* `-line`   -- color for the visual lines, borders, and separators.
* `-border` -- border for the visual container.
* `-radius` -- border-radius for the visual container.
* `-shadow` -- box-shadow for the visual container.

The container-specific variables follow the names of the visual containers:

| Container | Variables |
| --- | --- |
| `main` | `--main-back`, `--main-color`, `--main-line`, `--main-border`, `--main-radius`, `--main-shadow` |
| `menu` | `--menu-back`, `--menu-color`, `--menu-line`, `--menu-border`, `--menu-radius`, `--menu-shadow` |
| `sidebar` | `--sidebar-back`, `--sidebar-color`, `--sidebar-line`, `--sidebar-border`, `--sidebar-radius`, `--sidebar-shadow` |
| `header` | `--header-back`, `--header-color`, `--header-line`, `--header-border`, `--header-radius`, `--header-shadow` |
| `footer` | `--footer-back`, `--footer-color`, `--footer-line`, `--footer-border`, `--footer-radius`, `--footer-shadow` |
| `card` | `--card-back`, `--card-color`, `--card-line`, `--card-border`, `--card-radius`, `--card-shadow` |
| `info-box` | `--info-box-back`, `--info-box-color`, `--info-box-line`, `--info-box-border`, `--info-box-radius`, `--info-box-shadow` |

The following css variables are the default visual container variables:

* `--back`      -- background color for the visual container
* `--brandback` -- more branded background color for the visual container;
* `--color`     -- text color for the visual container
* `--line`      -- color for the visual lines, borders, and separators
* `--border`    -- border for the visual container
* `--radius`    -- border-radius for the visual container
* `--shadow`    -- box-shadow for the visual container

As these color values are defined at the `:root` level and can be redefined through additional page-level assignments,
enabling easy style adaptations without recompiling the CSS.

## CSS custom properties reference

Load a stylesheet, then override custom properties after it:

```html
<link rel="stylesheet" href="/iotstyle.css">
<style>
  :root {
    --main-width: 48em;
    --layout-padding: 0.75em;
    --card-gap: 12px;
  }
</style>
```

Most properties are declared on `:root`; component classes can also set local tokens.
The effective values below describe the current Sass implementation.

### Core, colors, and controls

| Variable | Default | Effect |
| --- | --- | --- |
| `--hue` | `220deg` | Base hue for the brand palette. |
| `--brand-00` ... `--brand-999` | Brand palette shades | Shared blue palette from white to black. |
| `--brand-color` | `hsl(var(--hue) 80% 30%)` | Brand accent color. |
| `--page-back`, `--page-color` | `light-dark(var(--brand-50), var(--brand-950))`, `red` | HTML/page background and text setup. |
| `--back`, `--brandback`, `--color` | Light/dark container, brand, text colors | Default visual-container colors. |
| `--line`, `--border`, `--radius`, `--shadow` | Brand line, `none`, `--border-radius`, `none` | Default visual-container line and shape properties. |
| `--link-color`, `--link-color-hover` | Light/dark brand colors | Normal and hovered links. |
| `--success-*`, `--warning-*`, `--error-*` | Hue-derived status colors | Status backgrounds, line colors, and text colors. |
| `--disabled`, `--brand-connect`, `--focus` | `gray`, `#00cc00`, `hsl(220deg 50% 50%)` | Disabled state, SVG connection state, and focus ring. |
| `--gap`, `--text-gap`, `--text-spacing` | `1em`, `0.5em`, `0.5rem` | General and text spacing. |
| `--layout-gap`, `--layout-padding`, `--layout-padding-l` | `1em`, `0.5em`, `calc(var(--layout-padding) * 4)` | Page layout spacing. |
| `--border-radius-s`, `--border-radius`, `--border-radius-l` | `0.25em`, `0.5em`, `1em` | Small, standard, and large corner radii. |
| `--input-padding-block`, `--input-padding-inline`, `--input-border-width` | `0.25rem`, `0.5rem`, `2px` | Input and button spacing and border width. |
| `--transition` | `0.3s ease` | Menu and layout transitions. |
| `--btn-primary-*`, `--btn-standard-*`, `--btn-disabled-*` | Button palette values | Button background, hover, text, and disabled state colors. |

### Page layout and visual containers

| Variable | Default | Effect |
| --- | --- | --- |
| `--sidebar-width` | `14em` | Sidebar width. |
| `--header-back`, `--header-color`, `--header-line`, `--header-border`, `--header-radius`, `--header-shadow` | Container defaults | Header background, text, line, border, radius, and shadow. |
| `--main-back`, `--main-color`, `--main-line`, `--main-border`, `--main-radius`, `--main-shadow` | Container defaults | Main area visual properties. |
| `--main-width` | `42em` | Single-column page width. |
| `--sidebar-back`, `--sidebar-color`, `--sidebar-line`, `--sidebar-border`, `--sidebar-radius`, `--sidebar-shadow` | Container defaults | Sidebar visual properties. |
| `--footer-back`, `--footer-color`, `--footer-line`, `--footer-border`, `--footer-radius`, `--footer-shadow` | Container defaults | Footer visual properties. |
| `--menu-back`, `--menu-color`, `--menu-line`, `--menu-border`, `--menu-radius`, `--menu-shadow` | Container defaults | Menu visual properties; `--menu-line` is initialized from `--menu-color`. |
| `--menu-top`, `--menu-width`, `--menu-padding` | `6em`, `14em`, `--layout-padding` | Menu position, width, and internal padding. |
| `--navbar-back`, `--navbar-back-hover`, `--navbar-color` | Primary brand colors and `white` | Navbar background, hover, and text. |
| `--dropshadow` | `rgb(0 0 0 / 40%) 4px 4px 12px 0` | Header-link hover and card `.shadow` shadow. |

### Cards

| Variable | Default | Effect |
| --- | --- | --- |
| `--card-width`, `--card-height`, `--card-gap` | `280px`, `320px`, `16px` | Card dimensions and grid spacing. |
| `--card-back`, `--card-color`, `--card-line`, `--card-border`, `--card-radius`, `--card-shadow` | Container defaults plus `--brand-500` line | Card visual properties. |
| `--card-padding`, `--card-image-size`, `--card-icon-size` | `0.5em`, `120px`, `2.75em` | Card content and icon/image sizing. |
| `--card-head`, `--card-head-active`, `--card-head-text` | Relative brand and text colors | Card header backgrounds and text. |

`.card-container.horizontal` sets `--card-width: 100%` and `--card-height: 7.2rem`.
`.card-container.col365` sets `--card-width: 365px` and `--card-gap: 10px`.

### Info boxes

| Variable | Default | Effect |
| --- | --- | --- |
| `--info-box-back`, `--info-box-color`, `--info-box-line`, `--info-box-border`, `--info-box-radius`, `--info-box-shadow` | Light/dark neutral defaults plus brand line | `.info-box` visual properties. |

`.success`, `.valid`, `.warning`, `.invalid`, and `.error` set local info-box tokens
to their status background, text, line, border, and shadow values.

### Tables, code, and documentation

| Variable | Default | Effect |
| --- | --- | --- |
| `--table-hue` | `220deg` | Table hue token. |
| `--table-border`, `--table-bg-head`, `--table-color`, `--table-bg-body`, `--table-bg-body2` | Light/dark border and body colors | Table borders, header, text, and alternating rows. |
| `--code-hue` | `48deg` | Shared code-block and inline-code hue. |
| `--code-text`, `--code-back` | Light/dark yellow values | Inline code text and background. |
| `--codeblock-text`, `--codeblock-back`, `--codeblock-border`, `--codeblock-radius` | `black`, pale hue, brand text border, `--text-spacing` | Code-block text, background, border, and radius. |
| `--note-hue`, `--important-hue`, `--caution-hue`, `--question-hue` | `240deg`, `261deg`, error hue, caution hue | Markdown alert borders and caution/question backgrounds. |
| `--grid-width`, `--grid-gap` | `20ch`, `1ch` | IoT grid tokens; no live grid consumer currently reads them. |

Use container-specific variables on `:root` or a page/container scope. Component-local
tokens in card containers and status/info-box classes intentionally override the root defaults.

## ul.nostyle 

no list style but semantic unnumbered list


