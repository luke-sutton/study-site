# Multilingual Sites

> **Remember:** Add **languages** in Settings, then turn on **Vary by culture** on the document types (and properties) that need translating. Editors fill in each language as a **variant** of the same page. **Culture and Hostnames** maps each language to a URL (`/en/`, `/da/` or a domain), templates read the current culture automatically, and **dictionary items** translate fixed text in templates.

## Two ways to build a multilingual site

| Approach | How it works | Good for |
|---|---|---|
| **Variants** (one tree) | Each page has a version per language; editors translate side by side | Sites where most pages exist in every language |
| **Separate trees** | One root per language, each with its own pages | Countries with genuinely different content |

Variants are the usual choice, and what this page covers.

## Setting up languages and variants

1. **Settings → Languages:** add the languages (for example English (UK) as the default and Danish). Each language can have a **fallback** language, used when a translation is missing.
2. **Document types:** tick **Vary by culture** on each document type that should be translated.
3. **Properties:** each property also has **Vary by culture**. Leave it off for values that are the same in every language (a phone number, a room's capacity), and turn it on for text.
4. **Content → Culture and Hostnames** on the root node: assign a domain or path to each language, such as `example.com/en` and `example.com/da`, or `example.co.uk` and `example.dk`.

Editors now see a language picker in the content editor and can save and publish each language separately.

## In templates

Umbraco works out the current culture from the URL, so templates don't change: `@Model.Title` shows the title in the visitor's language. To read a specific language, pass `culture`:

```cshtml
<h1>@(Model.Value<string>("title", culture: "da-DK"))</h1>
<a href="@Model.Url(culture: "da-DK")" hreflang="da">Dansk</a>
```

A language switcher loops over the cultures the page is published in:

```cshtml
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

## Dictionary items

Text that's part of the template rather than the content ("Read more", "Search", the footer copyright) goes in **dictionary items** (the Translation section). Each item has a key and a value per language:

```cshtml
<a href="@post.Url()">@Umbraco.GetDictionaryValue("Blog.ReadMore")</a>
```

Organise keys by area (`Blog.ReadMore`, `Footer.Copyright`) and create them before deploying the template that uses them.

## Things to plan for

- **Dates and numbers:** format them for the current culture (`post.PublishDate.ToString("D")` uses the request's culture, which Umbraco sets from the domain).
- **Search:** Examine indexes each language's values in separate fields, so search the current culture's fields.
- **Media:** alt text needs translating too; make the alt text property vary by culture.
- **Right-to-left languages** (Arabic, Hebrew) need `dir="rtl"` on the `<html>` element and CSS that copes with it.

## Quick recap

- Add languages (with fallbacks), then tick **Vary by culture** on document types and on each property that needs translating.
- Map each language to a URL or domain in **Culture and Hostnames**.
- Templates use the current culture automatically; pass `culture:` to read or link a specific language.
- Build a language switcher from `Model.Cultures` and add `hreflang` links.
- Put fixed template text in **dictionary items** and read it with `Umbraco.GetDictionaryValue(...)`.
