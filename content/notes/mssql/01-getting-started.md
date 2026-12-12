# Getting Started

> **Remember:** SQL Server stores data in **tables** (rows and columns) inside **databases**. You talk to it with **T-SQL**, Microsoft's version of SQL, usually from **SSMS**, **Azure Data Studio** or the `sqlcmd` command line.

## What is a relational database?

A **relational database** keeps data in **tables**. Each table describes one kind of thing:

| CustomerId | Name | Email |
|---|---|---|
| 1 | Ann | ann@example.com |
| 2 | Ben | ben@example.com |

- A **row** is one record (one customer).
- A **column** is one property, with a fixed **data type** (every `Email` is text).
- A **primary key** (`CustomerId`) uniquely identifies each row.
- Tables are **related** through keys: an `Orders` table stores a `CustomerId` to say who placed each order.

**SQL** (Structured Query Language) is the language for creating tables and reading or changing their data. Most SQL works on every database. Each product adds its own extras. SQL Server's version is called **T-SQL** (Transact-SQL).

## What SQL Server is

**Microsoft SQL Server** is a relational database server. It comes in several editions:

| Edition | Use |
|---|---|
| **Developer** | Free, full features, for development only |
| **Express** | Free, limited size (10 GB per database), fine for small apps |
| **Standard / Enterprise** | Paid production editions |
| **Azure SQL Database** | Managed SQL Server in the cloud |

> **Tip:** The quickest way to get a local server is Docker: `docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Str0ng!Passw0rd" -p 1433:1433 mcr.microsoft.com/mssql/server:2022-latest`.

## Tools for running queries

| Tool | What it is |
|---|---|
| **SSMS** (SQL Server Management Studio) | Windows app: query editor, object explorer, execution plans |
| **Azure Data Studio** / **VS Code mssql extension** | Cross-platform query editors |
| **`sqlcmd`** | Command-line client |
| JetBrains **DataGrip** / **Rider** | Database tools built into the IDE |

```bash
sqlcmd -S localhost -U sa -P 'Str0ng!Passw0rd' -Q "SELECT @@VERSION;"
```

In SSMS, write a query and press **F5** (or **Execute**). Highlight part of the script to run only that part.

## How a server is organised

**Server (instance)** → **databases** → **schemas** → **tables, views, procedures…**

- A **database** is a separate container with its own files and permissions.
- A **schema** groups objects inside a database. The default is `dbo` ("database owner").
- Write names as **two parts**, `schema.object`: `dbo.Customers`. It's clearer and slightly faster.

```sql
CREATE DATABASE Shop;
GO
USE Shop;               -- switch the current database
GO
CREATE SCHEMA Sales;    -- optional: group related tables
GO
```

`GO` isn't T-SQL. It tells SSMS and `sqlcmd` where one **batch** ends and the next begins. Some statements, such as `CREATE PROCEDURE`, must be first in their batch.

## Your first table and query

```sql
CREATE TABLE dbo.Customers (
    CustomerId INT IDENTITY(1, 1) PRIMARY KEY,   -- 1, 2, 3… generated for you
    Name       NVARCHAR(100) NOT NULL,
    Email      NVARCHAR(256) NOT NULL
);

INSERT INTO dbo.Customers (Name, Email)
VALUES (N'Ann', N'ann@example.com'),
       (N'Ben', N'ben@example.com');

SELECT CustomerId, Name, Email
FROM dbo.Customers
WHERE Name = N'Ann';
```

The next pages explain each of these statements in detail.

## Syntax basics

- Keywords aren't case-sensitive: `select` works, but `SELECT` in capitals is the common style.
- Text goes in **single quotes**: `'Ann'`. Put `N` in front for Unicode text: `N'Zoë'`.
- Names that clash with keywords or contain spaces go in **square brackets**: `[Order]`, `[First Name]`.
- End statements with `;`. It's optional in most places, but some statements require it, so make it a habit.
- Comments: `-- to end of line` and `/* block */`.
- Whether `'ann' = 'ANN'` is true depends on the **collation**. The default is case-insensitive.

## Quick recap

- Tables hold rows and columns; primary keys identify rows; keys relate tables.
- SQL Server's dialect is T-SQL; use SSMS, Azure Data Studio, DataGrip or `sqlcmd`.
- Server → database → schema (`dbo`) → objects; use two-part names like `dbo.Customers`.
- `GO` separates batches; `N'…'` for Unicode text; `[brackets]` for awkward names.
