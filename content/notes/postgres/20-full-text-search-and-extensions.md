# Full-Text Search & Extensions

> **Remember:** Postgres has built-in **full-text search**: turn text into a `tsvector`, a search into a `tsquery`, match with `@@` and speed it up with a GIN index. **Extensions** (`CREATE EXTENSION`) add features such as fuzzy matching (`pg_trgm`), maps (PostGIS) and vector search (pgvector).

## Why not just `LIKE`?

`WHERE body ILIKE '%index%'` can't use a normal index, so it reads every row. It also doesn't understand language: searching "running" won't find "run". Full-text search fixes both.

## Full-text search basics

```sql
SELECT to_tsvector('english', 'The quick foxes are running');
-- 'fox':3 'quick':2 'run':5      (stop words removed, words stemmed)

SELECT to_tsquery('english', 'fox & run');             -- 'fox' & 'run'
SELECT websearch_to_tsquery('english', 'quick -slow "brown fox"');   -- Google-style input

SELECT to_tsvector('english', 'The quick foxes are running')
       @@ to_tsquery('english', 'fox & run');          -- true
```

| Query syntax | Means |
|---|---|
| `a & b` | Both |
| `a \| b` | Either |
| `!a` | Not |
| `a <-> b` | `a` followed by `b` |
| `run:*` | Prefix match |

> **Tip:** Use `websearch_to_tsquery` for user input. It accepts everyday search syntax and never throws a syntax error.

## A searchable table

```sql
CREATE TABLE articles (
    id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title  TEXT NOT NULL,
    body   TEXT NOT NULL,
    search TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('english', title), 'A') ||
        setweight(to_tsvector('english', body),  'B')
    ) STORED
);

CREATE INDEX idx_articles_search ON articles USING gin (search);

SELECT id, title, ts_rank(search, q) AS rank
FROM articles, websearch_to_tsquery('english', 'postgres index') AS q
WHERE search @@ q
ORDER BY rank DESC
LIMIT 20;
```

- `setweight` makes title matches rank higher than body matches.
- `ts_headline('english', body, q)` returns a snippet with matches highlighted.

For very large or complex search (typo tolerance, facets), a dedicated engine such as Elasticsearch, OpenSearch or Meilisearch may be a better fit.

## Extensions

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
SELECT * FROM pg_extension;               -- installed
SELECT * FROM pg_available_extensions;    -- available on this server
```

| Extension | Adds |
|---|---|
| `pg_stat_statements` | Query performance statistics |
| `pg_trgm` | Similarity search and fast `LIKE '%term%'` |
| `pgcrypto` | Hashing and encryption functions |
| `citext` | Case-insensitive text type |
| `postgis` | Geospatial types, indexes and functions |
| `pgvector` | Vector columns and similarity search for AI embeddings |
| `btree_gist` | B-tree behaviour in GiST (exclusion constraints) |
| `postgres_fdw` | Query tables on other Postgres servers |
| `pg_cron` | Scheduled jobs inside the database |
| `uuid-ossp` | Extra UUID functions (`gen_random_uuid()` is built in now) |

Managed services (RDS, Azure, Supabase) support a fixed list of extensions. Check before relying on one.

## Fuzzy matching with `pg_trgm`

`pg_trgm` splits text into three-letter chunks (**trigrams**), which gives you typo-tolerant search and lets `LIKE '%term%'` use an index:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_products_name_trgm ON products USING gin (name gin_trgm_ops);

SELECT name FROM products WHERE name ILIKE '%note%';               -- can use the index
SELECT name, similarity(name, 'notbook') AS score
FROM products
WHERE name % 'notbook'                                             -- "similar enough"
ORDER BY score DESC;
```

## Vector search with pgvector

AI embedding models turn text into lists of numbers. Similar meanings give nearby vectors:

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE documents (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    content   TEXT NOT NULL,
    embedding VECTOR(1536)                     -- size depends on the embedding model
);

CREATE INDEX ON documents USING hnsw (embedding vector_cosine_ops);

SELECT id, content
FROM documents
ORDER BY embedding <=> $1                      -- $1 = the question's embedding; <=> = cosine distance
LIMIT 5;
```

This is the core of **RAG** (retrieval-augmented generation): find relevant documents, then give them to a language model.

## Quick recap

- `to_tsvector` + `to_tsquery`/`websearch_to_tsquery`, match with `@@`, rank with `ts_rank`.
- Store a generated `tsvector` column with a GIN index; `setweight` for title vs body.
- `CREATE EXTENSION` adds features; check what your host supports.
- `pg_trgm` for fuzzy search and indexed `%term%`; pgvector for embedding similarity.
