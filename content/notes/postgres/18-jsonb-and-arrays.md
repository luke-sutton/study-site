# JSONB & Arrays

> **Remember:** `JSONB` stores JSON documents in a binary form you can query and index. `->` returns JSON, `->>` returns **text**, and `@>` tests "contains". Arrays (`TEXT[]`) hold lists in one column and are **1-indexed**. Both are great for flexible extras, but data you join, filter or constrain often belongs in real columns.

## JSON vs JSONB

| | `JSON` | `JSONB` |
|---|---|---|
| Stored as | Exact text | Parsed binary |
| Keeps whitespace, key order, duplicate keys | Yes | No |
| Faster to query | No | **Yes** |
| Indexable with GIN | No | **Yes** |

Use `JSONB` unless you must keep the original text exactly.

```sql
CREATE TABLE customers (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        TEXT NOT NULL,
    tags        TEXT[] NOT NULL DEFAULT '{}',
    preferences JSONB NOT NULL DEFAULT '{}'
);

INSERT INTO customers (name, tags, preferences) VALUES
  ('Ann', ARRAY['vip', 'beta'], '{"theme": "dark", "notify": {"email": true}, "langs": ["en", "fr"]}'),
  ('Ben', '{}',                 '{"theme": "light"}');
```

## Reading and changing JSONB

```sql
-- preferences = {"theme": "dark", "notify": {"email": true}, "langs": ["en", "fr"]}

SELECT preferences -> 'notify'               FROM customers;  -- JSON object  {"email": true}
SELECT preferences ->> 'theme'               FROM customers;  -- text         dark
SELECT preferences #>> '{notify,email}'      FROM customers;  -- text at path true
SELECT * FROM customers WHERE preferences @> '{"theme": "dark"}';  -- contains
SELECT * FROM customers WHERE preferences ? 'theme';              -- key exists
SELECT * FROM customers WHERE preferences -> 'langs' ? 'fr';      -- array contains string

UPDATE customers SET preferences = jsonb_set(preferences, '{theme}', '"light"') WHERE id = 1;
UPDATE customers SET preferences = preferences || '{"beta": true}' WHERE id = 1;  -- merge
UPDATE customers SET preferences = preferences - 'beta' WHERE id = 1;             -- remove key
```

| Operator | Returns |
|---|---|
| `->` | JSON value (by key or array index) |
| `->>` | **Text** value |
| `#>` / `#>>` | JSON / text at a path |
| `@>` | Left contains right |
| `?`, `?\|`, `?&` | Key exists / any / all |

Useful functions: `jsonb_build_object`, `jsonb_agg`, `jsonb_array_elements`, `jsonb_each`, `to_jsonb`, `jsonb_path_query` (SQL/JSON path).

```sql
-- Build JSON from rows
SELECT c.id, jsonb_agg(jsonb_build_object('id', o.id, 'total', o.total)) AS orders
FROM customers AS c JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id;
```

> **Tip:** JSONB is great for flexible attributes, but don't put everything in JSON. Columns you filter, join or constrain often belong in real columns.

> **Gotcha:** `->>` returns **text**. To compare numbers, cast: `(data->>'qty')::int > 5`.

## Indexing JSONB

```sql
CREATE INDEX idx_customers_prefs ON customers USING gin (preferences);   -- @>, ?, ?|, ?&
CREATE INDEX idx_customers_prefs_path ON customers USING gin (preferences jsonb_path_ops);  -- smaller, @> only
CREATE INDEX idx_customers_theme ON customers ((preferences->>'theme')); -- B-tree on one key
```

A GIN index helps `preferences @> '{"theme": "dark"}'`. A B-tree expression index helps `preferences->>'theme' = 'dark'`.

## Turning JSON into rows

```sql
SELECT c.name, lang
FROM customers AS c,
     jsonb_array_elements_text(c.preferences->'langs') AS lang;   -- one row per language

SELECT key, value FROM jsonb_each('{"a": 1, "b": 2}'::jsonb);      -- one row per key

SELECT * FROM jsonb_to_recordset('[{"sku":"PEN-1","qty":2},{"sku":"PAD-1","qty":1}]')
         AS x(sku TEXT, qty INT);                                   -- JSON array → typed rows
```

## Arrays

```sql
SELECT * FROM customers WHERE 'vip' = ANY (tags);            -- contains this element
SELECT * FROM customers WHERE tags @> ARRAY['vip'];          -- contains all of these (GIN-indexable)
SELECT * FROM customers WHERE tags && ARRAY['vip', 'beta'];  -- overlaps: any in common
SELECT name, tags[1], cardinality(tags) FROM customers;      -- first element; number of elements
SELECT name, unnest(tags) AS tag FROM customers;             -- array → rows
SELECT array_agg(name ORDER BY name) FROM customers;         -- rows → array
UPDATE customers SET tags = array_append(tags, 'new') WHERE id = 2;
UPDATE customers SET tags = array_remove(tags, 'beta') WHERE id = 1;
CREATE INDEX idx_customers_tags ON customers USING gin (tags);
```

> **Gotcha:** Postgres arrays are **1-indexed**: `tags[1]` is the first element, and `tags[0]` is `NULL`.

## When to use JSONB and arrays

| Good fit | Better as tables and columns |
|---|---|
| User settings, feature flags | Anything you join on |
| Data from external APIs you store as-is | Values needing foreign keys or `CHECK`s |
| Optional attributes that vary by product type | Fields filtered or sorted in most queries |
| Short tag lists | Lists that grow without limit or need their own data |

## Quick recap

- Prefer `JSONB`; `->` JSON, `->>` text, `#>>` path, `@>` contains, `?` key exists.
- Update with `jsonb_set`, `||` (merge) and `-` (remove key).
- GIN indexes for `@>`/`?`; expression indexes for one key.
- `jsonb_array_elements`, `jsonb_each`, `jsonb_to_recordset` turn JSON into rows; `jsonb_agg` builds it.
- Arrays: `ANY`, `@>`, `&&`, `unnest`, `array_agg`; 1-indexed.
