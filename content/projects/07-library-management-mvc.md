---
level: 2
time: 3 weekends
stack: ASP.NET Core MVC, Razor, Identity, SQL Server, stored procedures, views
summary: A server-rendered library app with member logins, book loans, admin screens, stored procedures and SQL views.
---
# Library Management (MVC)

> **Remember:** This project practises **server-rendered** web apps and **SQL Server features**: controllers and Razor views, forms with validation, Identity logins with roles, and real business logic in stored procedures and views.

## Overview

A small library system. Members browse and search the catalogue, borrow and return books, and see their loans. Librarians (admins) manage books, members and overdue loans.

**User stories**

- As a visitor, I can browse and search books by title, author or genre.
- As a member, I can register, log in, borrow an available book and see my loans and due dates.
- As a librarian, I can add/edit books and copies, and see a list of overdue loans.
- As a librarian, I can't lend a copy that's already on loan.

## What you'll learn

- MVC controllers, Razor views and Tag Helpers — [MVC Apps](/notes/dotnet/mvc-apps), [Razor Views](/notes/dotnet/razor-views)
- Forms and validation — [Forms & Validation](/notes/dotnet/forms-and-validation)
- Identity, roles, CSRF protection — [Security & Authentication](/notes/dotnet/security-and-authentication)
- Stored procedures and views — [Stored Procedures](/notes/mssql/stored-procedures), [Views](/notes/mssql/views)
- Calling procedures from .NET — [Calling Stored Procedures](/notes/dotnet/calling-stored-procedures)

## Core features

- [ ] Catalogue with search, filtering and paging
- [ ] Book details page showing available copies
- [ ] Register / log in with ASP.NET Core Identity; roles: Member, Librarian
- [ ] Borrow and return, enforced by a stored procedure inside a transaction
- [ ] "My loans" page with due dates
- [ ] Librarian CRUD for books and copies (admin area)
- [ ] Overdue loans report from a SQL view
- [ ] Anti-forgery tokens on every form; Post/Redirect/Get after changes

## Step-by-step plan

### Step 1 — Design the database

```text
Books(BookId, Title, Author, Genre, Isbn)
Copies(CopyId, BookId → Books)
Loans(LoanId, CopyId → Copies, MemberId → AspNetUsers, LoanedAt, DueAt, ReturnedAt NULL)
```

A **copy** is a physical item; a **book** is the title. Add a unique filtered index so a copy can have only one active loan: `CREATE UNIQUE INDEX UX_Loans_ActiveCopy ON Loans(CopyId) WHERE ReturnedAt IS NULL;`

### Step 2 — Scaffold the app

```bash
dotnet new mvc -n Library --auth Individual     # MVC + Identity
```

Add EF Core entities for Books, Copies and Loans; migrate.

### Step 3 — Catalogue pages

`BooksController.Index(string? q, string? genre, int page = 1)` returns a view model with results and paging info. Use Tag Helpers for the search form and links, and a partial view for the book card.

### Step 4 — Borrowing with a stored procedure

```sql
CREATE OR ALTER PROCEDURE dbo.BorrowCopy
    @CopyId INT, @MemberId NVARCHAR(450), @Days INT = 14,
    @LoanId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    BEGIN TRANSACTION;
        IF EXISTS (SELECT 1 FROM dbo.Loans WITH (UPDLOCK, HOLDLOCK)
                   WHERE CopyId = @CopyId AND ReturnedAt IS NULL)
            THROW 50010, 'Copy is already on loan.', 1;
        INSERT INTO dbo.Loans (CopyId, MemberId, LoanedAt, DueAt)
        VALUES (@CopyId, @MemberId, SYSUTCDATETIME(), DATEADD(DAY, @Days, SYSUTCDATETIME()));
        SET @LoanId = SCOPE_IDENTITY();
    COMMIT;
END;
```

Call it from a `LoanService` (EF Core `ExecuteSqlRawAsync` with an output `SqlParameter`, or Dapper), catch error 50010 and show a friendly message. Put the procedure in a migration (`migrationBuilder.Sql(...)`) so it's versioned with the code.

### Step 5 — Overdue report with a view

```sql
CREATE OR ALTER VIEW dbo.OverdueLoans AS
SELECT l.LoanId, b.Title, u.Email, l.DueAt, DATEDIFF(DAY, l.DueAt, SYSUTCDATETIME()) AS DaysOverdue
FROM dbo.Loans l
JOIN dbo.Copies c ON c.CopyId = l.CopyId
JOIN dbo.Books b ON b.BookId = c.BookId
JOIN dbo.AspNetUsers u ON u.Id = l.MemberId
WHERE l.ReturnedAt IS NULL AND l.DueAt < SYSUTCDATETIME();
```

Map it in EF Core as a keyless entity (`modelBuilder.Entity<OverdueLoan>().HasNoKey().ToView("OverdueLoans")`) and show it on a librarian-only page.

### Step 6 — Roles and admin area

Seed a Librarian role and user at startup. Protect admin controllers with `[Authorize(Roles = "Librarian")]`. Use an MVC **Area** (`/Admin/...`) for librarian screens.

### Step 7 — Tests

Unit-test the loan service with a fake; integration-test borrowing twice to check the second attempt fails (Testcontainers SQL Server, since the procedure needs real SQL).

## Tips & gotchas

> **Tip:** Enforce important rules **in the database** too (unique filtered index, procedure checks). UI checks alone can be bypassed or raced by two users clicking at once.

> **Gotcha:** After a successful POST, always **redirect** (Post/Redirect/Get) — otherwise refreshing the page borrows the book again.

- Bind forms to **view models**, not entities (over-posting).
- Use `TempData` for "Book borrowed!" messages after the redirect.

## Stretch goals

- Reservations queue when all copies are on loan.
- Email reminders for due dates with a `BackgroundService`.
- Fines calculated by a SQL function.
- Export the overdue report to CSV.

## Show it off

- Talking points: where business rules live and why, preventing double-loans (transaction + locking + unique index), views for reporting, role-based authorization, PRG.
