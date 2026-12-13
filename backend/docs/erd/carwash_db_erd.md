# SparkleWash (`carwash_db`) — Verified Database ERD & Schema Reference

- **Database Engine:** MySQL `8.0.46` (`InnoDB`)
- **Database Name:** `carwash_db`
- **Verification Method:** Read-only inspection of `information_schema` (`TABLES`, `COLUMNS`, `STATISTICS`, `KEY_COLUMN_USAGE`, `REFERENTIAL_CONSTRAINTS`) against the live MySQL server.

---

## 1. Complete Entity-Relationship Diagram (Mermaid)

> **Legend:**
> - Solid lines (`||--o{`, `||--o|`) represent **database-enforced foreign key constraints**.
> - Dashed lines (`||..o{`) represent **application-level (polymorphic) relationships** without a MySQL foreign key constraint.
> - `migrations` is a standalone Laravel framework table with no relationships to domain tables.

```mermaid
erDiagram
    users {
        int user_id PK "AUTO_INCREMENT, NOT NULL"
        varchar(100) full_name "NOT NULL"
        varchar(100) email UK "UNIQUE, NOT NULL"
        varchar(255) password "NOT NULL"
        varchar(20) phone "NULL"
        enum role "NULL, default 'customer' (customer|admin|staff)"
        varchar(100) first_name "NULL"
        varchar(100) middle_name "NULL"
        varchar(100) last_name "NULL"
    }

    services {
        int service_id PK "AUTO_INCREMENT, NOT NULL"
        varchar(100) service_name "NOT NULL"
        text description "NULL"
        decimal(10_2) price "NOT NULL"
        int duration "NOT NULL"
        tinyint(1) is_active "NOT NULL, default 1"
    }

    appointments {
        int appointment_id PK "AUTO_INCREMENT, NOT NULL"
        int user_id FK "NOT NULL"
        int service_id FK "NOT NULL"
        date appointment_date "NOT NULL"
        time appointment_time "NOT NULL"
        enum status "NULL, default 'pending' (pending|confirmed|in_progress|completed|cancelled)"
        text notes "NULL"
        varchar(255) cancellation_reason "NULL"
    }

    payments {
        int payment_id PK "AUTO_INCREMENT, NOT NULL"
        int appointment_id FK,UK "UNIQUE, NOT NULL"
        decimal(10_2) amount "NOT NULL"
        varchar(50) payment_method "NULL"
        enum payment_status "NULL, default 'unpaid' (unpaid|paid)"
    }

    personal_access_tokens {
        bigint_unsigned id PK "AUTO_INCREMENT, NOT NULL"
        varchar(255) tokenable_type "NOT NULL (indexed w/ tokenable_id)"
        bigint_unsigned tokenable_id "NOT NULL (indexed w/ tokenable_type)"
        text name "NOT NULL"
        varchar(64) token UK "UNIQUE, NOT NULL"
        text abilities "NULL"
        timestamp last_used_at "NULL"
        timestamp expires_at "NULL (indexed)"
        timestamp created_at "NULL"
        timestamp updated_at "NULL"
    }

    migrations {
        int_unsigned id PK "AUTO_INCREMENT, NOT NULL"
        varchar(255) migration "NOT NULL"
        int batch "NOT NULL"
    }

    users ||--o{ appointments : "books (user_id)"
    services ||--o{ appointments : "selected in (service_id)"
    appointments ||--o| payments : "paid via (appointment_id, UNIQUE)"
    users ||..o{ personal_access_tokens : "authenticates via Sanctum (polymorphic, no DB FK)"
```

---

## 2. Verified Table Schemas

### 2.1 `users`
- **Engine:** `InnoDB` | **Collation:** `utf8mb4_0900_ai_ci`
- **Primary Key:** `user_id`
- **Unique Constraints:** `email` (`email`)
- **Foreign Keys:** None

| Column | Type | Nullable | Default | Key / Extra |
| --- | --- | --- | --- | --- |
| `user_id` | `int` | `NO` | `NULL` | `PRI`, `auto_increment` |
| `full_name` | `varchar(100)` | `NO` | `NULL` | |
| `email` | `varchar(100)` | `NO` | `NULL` | `UNI` |
| `password` | `varchar(255)` | `NO` | `NULL` | |
| `phone` | `varchar(20)` | `YES` | `NULL` | |
| `role` | `enum('customer','admin','staff')` | `YES` | `'customer'` | |
| `first_name` | `varchar(100)` | `YES` | `NULL` | |
| `middle_name` | `varchar(100)` | `YES` | `NULL` | |
| `last_name` | `varchar(100)` | `YES` | `NULL` | |

---

### 2.2 `services`
- **Engine:** `InnoDB` | **Collation:** `utf8mb4_0900_ai_ci`
- **Primary Key:** `service_id`
- **Unique Constraints:** None
- **Foreign Keys:** None

| Column | Type | Nullable | Default | Key / Extra |
| --- | --- | --- | --- | --- |
| `service_id` | `int` | `NO` | `NULL` | `PRI`, `auto_increment` |
| `service_name` | `varchar(100)` | `NO` | `NULL` | |
| `description` | `text` | `YES` | `NULL` | |
| `price` | `decimal(10,2)` | `NO` | `NULL` | |
| `duration` | `int` | `NO` | `NULL` | |
| `is_active` | `tinyint(1)` | `NO` | `1` | |

---

### 2.3 `appointments`
- **Engine:** `InnoDB` | **Collation:** `utf8mb4_0900_ai_ci`
- **Primary Key:** `appointment_id`
- **Indexes:** `PRIMARY (appointment_id)`, `user_id` (non-unique), `service_id` (non-unique)
- **Foreign Keys:**
  - `appointments_ibfk_1`: `appointments.user_id` → `users.user_id` (`ON UPDATE NO ACTION`, `ON DELETE NO ACTION`)
  - `appointments_ibfk_2`: `appointments.service_id` → `services.service_id` (`ON UPDATE NO ACTION`, `ON DELETE NO ACTION`)

| Column | Type | Nullable | Default | Key / Extra |
| --- | --- | --- | --- | --- |
| `appointment_id` | `int` | `NO` | `NULL` | `PRI`, `auto_increment` |
| `user_id` | `int` | `NO` | `NULL` | `MUL` (FK → `users.user_id`) |
| `service_id` | `int` | `NO` | `NULL` | `MUL` (FK → `services.service_id`) |
| `appointment_date` | `date` | `NO` | `NULL` | |
| `appointment_time` | `time` | `NO` | `NULL` | |
| `status` | `enum('pending','confirmed','in_progress','completed','cancelled')` | `YES` | `'pending'` | |
| `notes` | `text` | `YES` | `NULL` | |
| `cancellation_reason` | `varchar(255)` | `YES` | `NULL` | |

---

### 2.4 `payments`
- **Engine:** `InnoDB` | **Collation:** `utf8mb4_0900_ai_ci`
- **Primary Key:** `payment_id`
- **Unique Constraints:** `payments_appointment_id_unique` (`appointment_id`)
- **Foreign Keys:**
  - `payments_ibfk_1`: `payments.appointment_id` → `appointments.appointment_id` (`ON UPDATE NO ACTION`, `ON DELETE NO ACTION`)

| Column | Type | Nullable | Default | Key / Extra |
| --- | --- | --- | --- | --- |
| `payment_id` | `int` | `NO` | `NULL` | `PRI`, `auto_increment` |
| `appointment_id` | `int` | `NO` | `NULL` | `UNI` (FK → `appointments.appointment_id`) |
| `amount` | `decimal(10,2)` | `NO` | `NULL` | |
| `payment_method` | `varchar(50)` | `YES` | `NULL` | |
| `payment_status` | `enum('unpaid','paid')` | `YES` | `'unpaid'` | |

---

### 2.5 `personal_access_tokens`
- **Engine:** `InnoDB` | **Collation:** `utf8mb4_unicode_ci`
- **Primary Key:** `id`
- **Unique Constraints:** `personal_access_tokens_token_unique` (`token`)
- **Other Indexes:**
  - `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`, `tokenable_id`)
  - `personal_access_tokens_expires_at_index` (`expires_at`)
- **Foreign Keys:** None (Laravel Sanctum polymorphic relation via `tokenable_type` + `tokenable_id`)

| Column | Type | Nullable | Default | Key / Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint unsigned` | `NO` | `NULL` | `PRI`, `auto_increment` |
| `tokenable_type` | `varchar(255)` | `NO` | `NULL` | `MUL` (composite index seq 1) |
| `tokenable_id` | `bigint unsigned` | `NO` | `NULL` | (composite index seq 2) |
| `name` | `text` | `NO` | `NULL` | |
| `token` | `varchar(64)` | `NO` | `NULL` | `UNI` |
| `abilities` | `text` | `YES` | `NULL` | |
| `last_used_at` | `timestamp` | `YES` | `NULL` | |
| `expires_at` | `timestamp` | `YES` | `NULL` | `MUL` |
| `created_at` | `timestamp` | `YES` | `NULL` | |
| `updated_at` | `timestamp` | `YES` | `NULL` | |

---

### 2.6 `migrations`
- **Engine:** `InnoDB` | **Collation:** `utf8mb4_unicode_ci`
- **Primary Key:** `id`
- **Unique Constraints:** None
- **Foreign Keys:** None

| Column | Type | Nullable | Default | Key / Extra |
| --- | --- | --- | --- | --- |
| `id` | `int unsigned` | `NO` | `NULL` | `PRI`, `auto_increment` |
| `migration` | `varchar(255)` | `NO` | `NULL` | |
| `batch` | `int` | `NO` | `NULL` | |

---

## 3. Verified Relationships & Cardinalities Summary

| Parent Table | Child Table | Relationship | Cardinality | Enforcement | Notes |
| --- | --- | --- | --- | --- | --- |
| `users` | `appointments` | `users.user_id` → `appointments.user_id` | **1 : N** (One-to-Many) | DB FK (`appointments_ibfk_1`) | `user_id` is `NOT NULL` and non-unique; one user can book many appointments. |
| `services` | `appointments` | `services.service_id` → `appointments.service_id` | **1 : N** (One-to-Many) | DB FK (`appointments_ibfk_2`) | `service_id` is `NOT NULL` and non-unique; one service can be booked in many appointments. |
| `appointments` | `payments` | `appointments.appointment_id` → `payments.appointment_id` | **1 : 0..1** (One-to-One) | DB FK (`payments_ibfk_1`) + `UNIQUE` (`payments_appointment_id_unique`) | `appointment_id` is `NOT NULL` and `UNIQUE` in `payments`, guaranteeing at most one payment record per appointment. |
| `users` | `personal_access_tokens` | `users.user_id` ↔ `tokenable_id` (where `tokenable_type = 'App\Models\User'`) | **1 : N** (One-to-Many) | Application-level (Laravel Sanctum) | Polymorphic relation; no MySQL FK constraint (`tokenable_id` is `bigint unsigned` while `users.user_id` is `int`). |
| `migrations` | *(none)* | Standalone | N/A | Framework metadata | Tracks executed Laravel migrations; not part of business domain data. |
