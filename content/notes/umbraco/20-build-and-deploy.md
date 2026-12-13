# Build & Deploy

> **Remember:** An Umbraco site has **two kinds of change**: **code and schema** (C#, templates, document types) that move **up** from development to staging to production through Git, and **content** that editors create in production and that moves **down**. Keep document types in Git with **uSync** or **Umbraco Deploy**, store **media** in cloud storage, use **SQL Server** in production, back up before upgrades, and deploy the **same Release build** to staging then production.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Keep document types in Git | `dotnet add package uSync`; commit the `uSync/` folder |
| Import schema changes on another environment | Start the site (uSync imports on start-up), or **Settings → uSync → Import** |
| Copy content down from production | Back up production's database and restore it on staging (or Umbraco Deploy) |
| Store media in Azure | `Umbraco.StorageProviders.AzureBlob` + `.AddAzureBlobMediaFileSystem()` |
| Build for release | `dotnet publish -c Release -o ./publish` |
| Run in Docker | `dotnet new umbraco --add-docker` adds a Dockerfile |
| Upgrade the database during a deployment | `Umbraco:CMS:Unattended:UpgradeUnattended: true` |
| Apply my own EF Core migrations | An `UmbracoApplicationStartedNotification` handler ([Custom Database Tables](/notes/umbraco/custom-database-tables)) |
| Lock the live server down | Production runtime mode ([Configuration & Environments](/notes/umbraco/configuration-and-environments#lock-a-live-server-down)) |

## Keep document types in Git

Document types, data types, templates' records, languages and dictionary items live in the **database**. A sync tool writes them to files you commit, so they move like code.

**uSync** (free, community):

```bash
dotnet add package uSync
```

1. Run the site. uSync writes every document type, data type and so on to the `uSync/` folder, and updates the files whenever you save one in the backoffice.
2. Commit the `uSync/` folder with the code that uses the change (a template that reads a new property, for example).
3. On another environment, the site imports the changes when it starts. To import by hand, go to **Settings → uSync** and choose **Import**.

**Umbraco Deploy** (paid, built into Umbraco Cloud) does the same, and can also move content and media between environments from the backoffice.

> **Gotcha:** The classic Umbraco mistake is creating a document type by hand in development and again in production. The two get different keys, and nothing lines up: uSync can't match them, and content references break. Use a sync tool from day one.

## Copy content down to staging

Editors work in **production**. To test against real content, copy it **down**:

1. Back up production's database (and its media container).
2. Restore it on staging.
3. Start staging: uSync imports any newer schema changes from the build on top.

Never copy staging content **up** over production's: editors' work since the copy would be lost.

## Store media in cloud storage

On cloud hosting the server's disk may be temporary or not shared between instances, so store media in **Azure Blob Storage**:

```bash
dotnet add package Umbraco.StorageProviders.AzureBlob
```

```csharp
// Program.cs
builder.CreateUmbracoBuilder()
    .AddBackOffice()
    .AddWebsite()
    .AddDeliveryApi()
    .AddComposers()
    .AddAzureBlobMediaFileSystem()
    .Build();
```

The connection string and container name go in configuration under `Umbraco:Storage:AzureBlob:Media`. Put a CDN in front of the container for speed. Media files never go in Git.

## Build and publish

```bash
dotnet publish -c Release -o ./publish
```

Templates are compiled into the app (with `RazorCompileOnPublish`) and the committed models are included. Build in **Release**: production runtime mode refuses to start otherwise.

To run in a container, create the project with `dotnet new umbraco --add-docker` (or add a Dockerfile like any ASP.NET Core app). Mount or configure storage for media, logs and the Examine indexes.

## Deploy through staging to production

A typical pipeline:

1. CI builds in **Release**, runs the tests and publishes the app.
2. Deploy to **staging**. uSync imports schema changes when it starts; Umbraco runs its database upgrades (`UpgradeUnattended`) and your EF Core migrations.
3. Check the site **and the backoffice** on staging.
4. **Back up** production's database, then deploy the **same build** to production.

## Upgrade Umbraco safely

1. Read the release notes for breaking changes; upgrade one major version at a time.
2. Upgrade the packages in development, fix the build, and test.
3. Test the upgrade on staging with a **copy of production's database**.
4. Back up production, then deploy. With `UpgradeUnattended`, the database upgrades as the new version starts.

## How it works

### What lives where

| Thing | Where it lives | How it moves |
|---|---|---|
| C# code, templates, CSS | Git | Your CI/CD pipeline |
| Document types, data types, dictionary items | The database | A **sync tool** (uSync or Umbraco Deploy) writes them to files in Git |
| Content (pages) | The database | Editors work in **production**; copy it **down** to staging when needed |
| Media files | `wwwroot/media` locally; cloud storage in production | Copied down with content when needed |
| Search indexes | Files on each server | Rebuilt automatically |

### Hosting options

| Option | What you manage | Notes |
|---|---|---|
| **Umbraco Cloud** | Very little | Paid; includes Deploy, environments and upgrades |
| **Azure App Service** / other PaaS | The app settings and database | Popular; follow Umbraco's guidance for its settings |
| **Containers** (Docker) | The image and the platform | `--add-docker` adds a Dockerfile |
| **A VM or IIS** | Everything | Full control, more maintenance |

### Load balancing

Running several web servers needs care: one server (or a dedicated instance) handles the backoffice and scheduled tasks while the others only serve the website, and each server must hear when content changes. Umbraco's load-balancing documentation covers the settings. Many sites never need it: one well-sized server with good caching goes a long way.

## Quick recap

- Code and schema move **up** through Git; content moves **down** from production.
- **uSync** (or Umbraco Deploy) puts document types in Git; never recreate them by hand.
- Media in Azure Blob Storage (with a CDN) on cloud hosting; never in Git.
- `dotnet publish -c Release`; staging first, back up production, deploy the same build.
- Upgrades: one major version at a time, tested on a copy of production, with `UpgradeUnattended`.
