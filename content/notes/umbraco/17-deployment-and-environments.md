# Deployment & Environments

> **Remember:** An Umbraco site has **two kinds of change**: **code and schema** (C#, templates, document types) that developers move from development → staging → production, and **content** that editors create in production. Keep document types in source control with a sync tool, store **media** in cloud storage, use **SQL Server** in production, and turn on **production runtime mode** on live servers.

## What lives where

| Thing | Where it lives | How it moves |
|---|---|---|
| C# code, templates, CSS | Git | Your CI/CD pipeline |
| Document types, data types, templates' database records | The database | A **sync tool** (uSync or Umbraco Deploy) writes them to files in Git |
| Content (pages) | The database | Editors work in **production**; copy it **down** to staging when needed |
| Media files | `wwwroot/media` locally; cloud storage in production | Copied down with content when needed |
| Search indexes | Files on each server | Rebuilt automatically |

> **Gotcha:** the classic Umbraco mistake is creating a document type by hand in development and then again in production. The two get different keys, and nothing lines up. Use a sync tool from day one.

## Syncing document types

- **uSync** (free, community) writes document types, data types, templates, languages and dictionary items to files in a `uSync` folder whenever you save them. Commit the folder; when the site starts in another environment, uSync imports the changes.
- **Umbraco Deploy** (paid, built into Umbraco Cloud) does the same and can also move content and media between environments.

With either tool, schema changes flow **up** through Git like code, and content flows **down** from production.

## Configuration per environment

Use the usual ASP.NET Core layering: `appsettings.json`, then `appsettings.{Environment}.json`, then environment variables. Typical differences:

| Setting | Development | Production |
|---|---|---|
| `ConnectionStrings:umbracoDbDSN` | SQLite or local SQL Server | Azure SQL / SQL Server (a **secret**, from the host's settings) |
| `Umbraco:CMS:ModelsBuilder:ModelsMode` | `SourceCodeAuto` | `Nothing` |
| `Umbraco:CMS:Runtime:Mode` | `BackofficeDevelopment` | `Production` |
| `Umbraco:CMS:WebRouting:UmbracoApplicationUrl` | not set | `https://www.example.com` |
| `Umbraco:CMS:Global:UseHttps` | `false` | `true` |
| `Umbraco:CMS:Hosting:Debug` | `true` | `false` |

In production mode, Umbraco won't start unless the app was built in **Release**, the application URL is set and `ModelsMode` is `Nothing` (see [Models Builder](/notes/umbraco/models-builder)).

## The database

- **SQLite** is great for development and small sites with one server.
- **SQL Server** (or Azure SQL) is the normal choice in production. The connection string's provider name is `Microsoft.Data.SqlClient`.
- Umbraco upgrades its own database schema when a new version starts. `"Unattended": { "UpgradeUnattended": true }` lets that happen without someone clicking through the upgrade screen, which suits automated deployments.
- Take a **backup before every upgrade**, and test upgrades on staging with a copy of production data first.

## Media in cloud storage

On cloud hosting the server's disk may be temporary or not shared between instances, so store media in **Azure Blob Storage** with the `Umbraco.StorageProviders.AzureBlob` package:

```csharp
builder.CreateUmbracoBuilder()
    .AddBackOffice()
    .AddWebsite()
    .AddDeliveryApi()
    .AddComposers()
    .AddAzureBlobMediaFileSystem()
    .Build();
```

The connection string and container name go in configuration under `Umbraco:Storage:AzureBlob:Media`. Put a CDN in front of the container for speed.

## Hosting options

| Option | What you manage | Notes |
|---|---|---|
| **Umbraco Cloud** | Very little | Paid; includes Deploy, environments and upgrades |
| **Azure App Service** / other PaaS | The app settings and database | Popular; follow Umbraco's guidance for its settings |
| **Containers** (Docker) | The image and the platform | `dotnet new umbraco --add-docker` adds a Dockerfile |
| **A VM or IIS** | Everything | Full control, more maintenance |

## Load balancing

Running several web servers needs care: one server (or a dedicated instance) should handle the backoffice and scheduled tasks, while the others only serve the website, and each server needs to know when content changes. Umbraco's load-balancing documentation covers the settings. Many sites never need it: one well-sized server with good caching goes a long way.

## A deployment pipeline

1. CI builds in **Release**, runs the tests and publishes the app (templates compiled, models included).
2. Deploy to **staging**. uSync imports schema changes when it starts; Umbraco runs any database upgrades and your EF Core migrations.
3. Check the site and the backoffice on staging.
4. Back up production's database, then deploy the **same build** to production.

## Quick recap

- Code and schema move **up** (dev → staging → production) through Git; content moves **down** from production.
- Use **uSync** or **Umbraco Deploy** so document types are files in Git; never recreate them by hand.
- Configure per environment: SQL Server, `ModelsMode: Nothing`, production runtime mode, application URL, HTTPS.
- Store media in Azure Blob Storage (with a CDN) on cloud hosting.
- Back up before upgrades and deploy the same Release build to staging, then production.
