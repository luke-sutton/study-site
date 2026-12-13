# Extending the Backoffice

> **Remember:** Since Umbraco 14 the backoffice is built from **web components** (with the Lit library and Umbraco's **UUI** component library). You extend it by registering **extensions** (dashboards, sections, property editors, actions) in an **`umbraco-package.json`** file in `App_Plugins/<YourPackage>/`. Each extension points at a JavaScript module that defines a custom element.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add any backoffice extension | Register it in `App_Plugins/<YourPackage>/umbraco-package.json` |
| Add a dashboard | A `dashboard` extension + a JavaScript module defining a custom element |
| Add a section | A `section` extension (and give user groups access to it) |
| A custom editing control | A `propertyEditorUi` extension, then a data type that uses it |
| Use TypeScript | The `umbraco-extension` template (Vite build) |
| Load data from your own code | An API controller the element calls with `fetch` |

## Add a dashboard

**1. Register it** in `App_Plugins/RoomBook/umbraco-package.json`:

```json
{
  "$schema": "../../umbraco-package-schema.json",
  "name": "RoomBook",
  "version": "1.0.0",
  "extensions": [
    {
      "type": "dashboard",
      "alias": "RoomBook.Dashboard.Rooms",
      "name": "RoomBook Rooms Dashboard",
      "element": "/App_Plugins/RoomBook/rooms-dashboard.js",
      "weight": 10,
      "meta": {
        "label": "Rooms",
        "pathname": "rooms"
      },
      "conditions": [
        {
          "alias": "Umb.Condition.SectionAlias",
          "match": "Umb.Section.Content"
        }
      ]
    }
  ]
}
```

- `alias` must be unique; prefix it with your package name.
- `meta.label` is the tab's text; `pathname` is its URL segment.
- The **condition** shows the dashboard only in the Content section.
- The `$schema` line gives you autocomplete and validation in your editor.

**2. Write the element** in `App_Plugins/RoomBook/rooms-dashboard.js`. The backoffice provides Lit and its own helpers through **import maps**, so you import them by name without installing anything:

```js
import { LitElement, html, css } from '@umbraco-cms/backoffice/external/lit';
import { UmbElementMixin } from '@umbraco-cms/backoffice/element-api';

export default class RoomBookDashboard extends UmbElementMixin(LitElement) {
  static properties = { rooms: { state: true } };

  constructor() {
    super();
    this.rooms = [];
  }

  async connectedCallback() {
    super.connectedCallback();
    const response = await fetch('/api/rooms');
    this.rooms = await response.json();
  }

  render() {
    return html`
      <uui-box headline="Meeting rooms">
        <ul>
          ${this.rooms.map((room) => html`<li>${room.name}: ${room.capacity} seats</li>`)}
        </ul>
      </uui-box>
    `;
  }

  static styles = css`
    :host {
      display: block;
      padding: var(--uui-size-layout-1);
    }
  `;
}

customElements.define('roombook-rooms-dashboard', RoomBookDashboard);
```

- The module's **default export** is the element class Umbraco creates.
- `UmbElementMixin` connects the element to the backoffice's contexts (notifications, the current user, localisation).
- `<uui-box>` is from UUI, so the dashboard matches the rest of the backoffice.

**3. Reload the backoffice** (restart the site if the tab doesn't appear, because Umbraco caches the package files), and the **Rooms** tab appears on the Content dashboard.

> **Warning:** this dashboard calls a **public** endpoint, which is fine for public room data. For data only backoffice users may see, write a controller that requires backoffice authentication, and call it with the user's access token (the Umbraco documentation's "Creating a backoffice API" guide shows how). Never protect backoffice data by simply not linking to it.

## Use TypeScript and a build step

Plain JavaScript is fine for small extensions. For anything bigger, use the **extension template**, which sets up TypeScript, Vite and types for the backoffice APIs:

```bash
dotnet new umbraco-extension -n RoomBook.Extensions
```

It creates a Razor Class Library: the compiled JavaScript ends up in `wwwroot/App_Plugins/…`, and you reference the project (or pack it as a NuGet package) from your site.

## Add a custom property editor

A property editor has two halves:

- a **property editor schema** (server side) that says how the value is stored and validated, often reusing a built-in one such as `Umbraco.Plain.String` or `Umbraco.Plain.Json`;
- a **property editor UI** (`propertyEditorUi` extension) that's the web component editors use. It receives the current `value` and dispatches a `change` event when the editor changes it.

Then create a data type that uses your UI, and add it to document types like any other.

## How it works

### What you can add

| Extension type | What it is | Example |
|---|---|---|
| `dashboard` | A tab on a section's start page | Today's bookings, site health |
| `section` | A new top-level section | A "Bookings" area for staff |
| `propertyEditorUi` | A custom editing control for a property | A colour picker limited to brand colours |
| `workspaceView` | An extra tab when editing an item | A preview of how a page looks on social media |
| `entityAction` | An item in an item's "…" menu | "Duplicate with all children" |
| `headerApp` | An icon in the top bar | A link to the team's help desk |

> **Note:** Umbraco 13 and earlier used an AngularJS backoffice with `package.manifest` files. Those extensions don't work in Umbraco 14 and later, so check the version of any tutorial or package.

### Good habits

- Check whether a built-in property editor, a block or an existing package already does the job before writing an extension.
- Prefix every alias and element name with your package name, to avoid clashes.
- Use UUI components and the backoffice's CSS variables so the extension looks native and supports themes.
- Keep secrets and business rules on the server; the backoffice JavaScript is downloaded to the browser.

## Quick recap

- The backoffice (Umbraco 14+) is web components; extend it with entries in `App_Plugins/<Package>/umbraco-package.json`.
- An extension has a `type`, a unique `alias`, an `element` module and optional `conditions` (such as a section).
- Elements use Lit and `UmbElementMixin`, imported from `@umbraco-cms/backoffice/...`, and UUI components like `<uui-box>`.
- Use `dotnet new umbraco-extension` for TypeScript and Vite; protect backoffice data with authenticated APIs.
- AngularJS `package.manifest` extensions from Umbraco 13 and earlier don't work in 14+.
