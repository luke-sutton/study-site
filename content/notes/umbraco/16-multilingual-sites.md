# Multilingual Sites

> **Remember:** Add **languages** in Settings, turn on **Allow vary by culture** on the document types (and **Vary by culture** on the properties) that need translating, and editors fill in each language as a **variant** of the same page. **Culture and Hostnames** on the root maps each language to a URL (`/en/`, `/da/` or a domain). Templates use the current culture automatically, and **dictionary items** translate fixed text in templates.

## Cheat sheet

| I want to… | Backoffice | Code |
|---|---|---|
| Add a language | **Settings → Languages → Add language** | |
| Use another language when a translation is missing | The language → **Fall back language** | |
| Make a page type translatable | Document type → **Settings** view → **Allow vary by culture** | |
| Make one field translatable | The property's settings → **Vary by culture** | |
| Give each language its URL | Root page → **… → Culture and Hostnames → Add new hostname** | |
| Show the current language's value | | `@Model.Title` (automatic) |
| Read or link another language | | `Model.Value<string>("title", culture: "da-DK")`, `Model.Url(culture: "da-DK")` |
| Add a language switcher | | Loop over `Model.Cultures.Keys` |
| Translate fixed template text | **Translation → Dictionary → … → Create** | `@Umbraco.GetDictionaryValue("Blog.ReadMore")` |

## Add the languages

1. Go to **Settings → Languages**.
2. Select **Add language** and choose it, for example **Danish (Denmark)**.
3. Optionally choose a **Fall back language** (for example English), used when a Danish value is missing.
4. Select **Save**. Repeat for each language.

One language is the **Default language** (usually the one the site was installed with); it's used for content that doesn't vary.

## Make pages translatable

Turn on variation for each document type that should be translated:

1. Go to **Settings → Document Types** and open the type (for example **Blog Post**).
2. Select the **Settings** view and turn on **Allow vary by culture**.
3. Back on **Design**, open each property that holds text and turn on **Vary by culture**, then **Submit**. Leave it off for values that are the same in every language (a phone number, a room's capacity).
4. Select **Save**.

Editors now see a language picker at the top of the content editor, and can save and publish each language separately.

## Give each language its URL

1. In **Content**, hover over the root page (Home), select **…**, then **Culture and Hostnames**.
2. Select **Add new hostname** and enter a domain or path, such as `example.com/en`, and choose **English** for it.
3. Add another for each language: `example.com/da` with **Danish**, or a separate domain like `example.dk`.
4. Select **Save**.

Umbraco now knows the culture from the URL: `/da/blog/` shows the Danish variant.

## Show content in the visitor's language

Templates don't change: `@Model.Title` shows the title in the culture the URL selected. To read or link a specific language, pass `culture`:

```cshtml
<h1>@(Model.Value<string>("title", culture: "da-DK"))</h1>
<a href="@Model.Url(culture: "da-DK")" hreflang="da">Dansk</a>
```

## Add a language switcher

Loop over the cultures this page is published in:

```cshtml
@* Views/Partials/languageSwitcher.cshtml *@
@inherits UmbracoViewPage
@using System.Globalization
<nav aria-label="Language">
    @foreach (var culture in Model.Cultures.Keys)
    {
        <a href="@Model.Url(culture)" hreflang="@culture" lang="@culture">
            @CultureInfo.GetCultureInfo(culture).NativeName
        </a>
    }
</nav>
```

Add `<link rel="alternate" hreflang="…" href="…">` tags in the layout too, so search engines know the pages are translations of each other.

## Translate fixed template text

Text that's part of the template rather than the content ("Read more", "Search", the footer copyright) goes in **dictionary items**:

1. Go to the **Translation** section.
2. Hover over **Dictionary**, select **…**, then **Create**.
3. Name it by area, such as `Blog.ReadMore`.
4. Fill in a value for each language, and select **Save**.

```cshtml
<a href="@post.Url()">@Umbraco.GetDictionaryValue("Blog.ReadMore")</a>
```

Create dictionary items before deploying the template that uses them; a missing item shows nothing.

## How it works

### Variants or separate trees?

| Approach | How it works | Good for |
|---|---|---|
| **Variants** (one tree) | Each page has a version per language; editors translate side by side | Sites where most pages exist in every language |
| **Separate trees** | One root per language, each with its own pages | Countries with genuinely different content |

Variants are the usual choice, and what this page covers.

### Things to plan for

- **Dates and numbers:** format them for the current culture (`post.PublishDate.ToString("D")` uses the request's culture, which Umbraco sets from the hostname).
- **Search:** Examine indexes each language's values in separate fields, so search the current culture's fields.
- **Media:** alt text needs translating too; make the alt text property vary by culture.
- **404 pages:** add an `Error404Collection` entry per culture ([Content, Media & Publishing](/notes/umbraco/content-media-and-publishing#show-a-friendly-page-not-found)).
- **Right-to-left languages** (Arabic, Hebrew) need `dir="rtl"` on `<html>` and CSS that copes with it.

## Quick recap

- **Settings → Languages → Add language** (with a **Fall back language**).
- **Allow vary by culture** on the document type's **Settings** view, and **Vary by culture** on each text property.
- **Culture and Hostnames → Add new hostname** on the root maps each language to a URL or domain.
- Templates use the current culture automatically; pass `culture:` to read or link a specific language; build a switcher from `Model.Cultures`.
- Fixed template text goes in **dictionary items** (`Umbraco.GetDictionaryValue(…)`).
