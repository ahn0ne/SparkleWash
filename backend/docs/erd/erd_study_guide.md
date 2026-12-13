# SparkleWash Database ERD — Beginner-Friendly Study Guide & Professor Q&A

This guide explains every table, key, and relationship in `carwash_db` in plain language so you can confidently explain the design during a class presentation or professor Q&A.

---

## 1. Big Picture: How the System Works

SparkleWash is a car wash booking system. At its core, there are **4 business tables** and **2 framework/security tables**:

- **Business Tables:** `users`, `services`, `appointments`, `payments`
- **Security / Authentication Table:** `personal_access_tokens` (used by Laravel Sanctum for API login tokens)
- **Framework Metadata Table:** `migrations` (used by Laravel to track database setup history)

---

## 2. Table-by-Table Explanation

### `users` — Who uses the system
- **What it stores:** Customers, staff, and admins (`role` can be `'customer'`, `'staff'`, or `'admin'`, defaulting to `'customer'`).
- **Primary Key (`user_id`):** Auto-incrementing integer that uniquely identifies every person.
- **Unique Constraint (`email`):** No two accounts can share the same email address.
- **Why `password` is `varchar(255)`:** Passwords are stored as secure hashes (never plain text), which require extra length.
- **Name fields:** Has `full_name` (required) plus optional `first_name`, `middle_name`, and `last_name` for structured name storage.

### `services` — What the car wash offers
- **What it stores:** The car wash packages/services (e.g., Basic Wash, Wax, Full Detailing).
- **Primary Key (`service_id`):** Auto-incrementing integer identifying each service.
- **Key Columns:**
  - `service_name` (`varchar(100)`, required): Name of the service.
  - `description` (`text`, optional): Details about what is included.
  - `price` (`decimal(10,2)`, required): Exact monetary price (uses `decimal` instead of `float` to avoid rounding errors with money).
  - `duration` (`int`, required): How many minutes the service takes (used by the backend to calculate overlapping time slots across 3 wash bays).
  - `is_active` (`tinyint(1)`, required, default `1`): Soft on/off switch (`1` = available to book, `0` = hidden/archived) so old appointments still keep their reference to the service without breaking foreign keys.

### `appointments` — Who booked what service, and when
- **What it stores:** Every car wash booking.
- **Primary Key (`appointment_id`):** Auto-incrementing integer for each booking.
- **Foreign Keys:**
  - `user_id` → links to `users.user_id` (who made the booking).
  - `service_id` → links to `services.service_id` (which car wash service was booked).
- **Scheduling & Status:**
  - `appointment_date` (`date`) & `appointment_time` (`time`): When the wash is scheduled.
  - `status` (`enum`): Tracks lifecycle: `pending` → `confirmed` → `in_progress` → `completed` (or `cancelled`). Defaults to `pending`.
  - `notes` (`text`, optional) & `cancellation_reason` (`varchar(255)`, optional).

### `payments` — Payment record for each appointment
- **What it stores:** How much is owed/paid and how it was paid.
- **Primary Key (`payment_id`):** Auto-incrementing integer.
- **Foreign Key + Unique Constraint (`appointment_id`):**
  - References `appointments.appointment_id`.
  - Has a **`UNIQUE` index** (`payments_appointment_id_unique`), which guarantees **at most one payment per appointment**.
- **Key Columns:**
  - `amount` (`decimal(10,2)`, required): Exact payment amount.
  - `payment_method` (`varchar(50)`, optional): E.g., `cash` or `gcash` (validated in Laravel).
  - `payment_status` (`enum('unpaid','paid')`, default `'unpaid'`).

### `personal_access_tokens` — API login tokens (Laravel Sanctum)
- **What it stores:** Bearer tokens issued when a user logs into the API (so they stay authenticated across requests without resending their password).
- **Primary Key (`id`):** `bigint unsigned` auto-increment.
- **Unique Constraint (`token`):** `varchar(64)` unique hashed token string.
- **Polymorphic Columns (`tokenable_type`, `tokenable_id`):**
  - Instead of hardcoding a foreign key to `users`, Laravel Sanctum stores the model class name in `tokenable_type` (e.g., `App\Models\User`) and the user's ID in `tokenable_id`.
  - Indexed together (`personal_access_tokens_tokenable_type_tokenable_id_index`) so looking up a user's tokens is fast.
- **Lifecycle Columns:** `name` (token label/device), `abilities` (permissions), `last_used_at`, `expires_at` (indexed), `created_at`, `updated_at`.

### `migrations` — Laravel's schema version tracker
- **What it stores:** A list of migration filenames (`migration`) and batch numbers (`batch`) that have already been applied to `carwash_db`.
- **Why it exists:** When running `php artisan migrate`, Laravel checks this table so it doesn't re-run old schema changes.
- **Relationships:** None. It is purely an internal framework housekeeping table.

---

## 3. Relationships Explained Simply

1. **`users` → `appointments` (One-to-Many / 1:N)**
   - **Meaning:** One user can book many appointments, while each appointment belongs to exactly one user (`user_id` is `NOT NULL`).
   - **Database proof:** Foreign key `appointments_ibfk_1` on `appointments.user_id`.

2. **`services` → `appointments` (One-to-Many / 1:N)**
   - **Meaning:** One service can be chosen in many appointments, while each appointment is for one specific service (`service_id` is `NOT NULL`).
   - **Database proof:** Foreign key `appointments_ibfk_2` on `appointments.service_id`.

3. **`appointments` → `payments` (One-to-One / 1:1 or 1:0..1)**
   - **Meaning:** An appointment can have at most one payment record, and every payment record must belong to one appointment.
   - **Database proof:** Foreign key `payments_ibfk_1` on `payments.appointment_id` **plus** the `UNIQUE` constraint `payments_appointment_id_unique`. Without that `UNIQUE` constraint, it would be 1:N instead of 1:1!

4. **`users` → `personal_access_tokens` (One-to-Many / 1:N, Application-Level)**
   - **Meaning:** One user can have multiple active login tokens (for example, logged in on a phone and a laptop at the same time).
   - **Why there is NO database foreign key:** Laravel Sanctum uses a **polymorphic** design (`tokenable_type` + `tokenable_id`) so it can theoretically attach tokens to any authenticatable model. Also, `tokenable_id` is `bigint unsigned` while `users.user_id` is `int`, so MySQL cannot create a direct FK between them.

---

## 4. Likely Professor Questions & Strong Answers

**Q1: Why is `appointments` to `payments` a 1:1 relationship instead of 1:N? How did you enforce it?**
> Each appointment represents a single booked service with one total charge, so it only needs one payment record. In MySQL, it is enforced by combining a foreign key (`payments_ibfk_1` on `appointment_id`) with a `UNIQUE` constraint (`payments_appointment_id_unique`).

**Q2: Is `appointments` acting as a bridge/associative table between `users` and `services`?**
> Yes, conceptually it connects `users` and `services` (a user books a service), turning a many-to-many idea into two 1:N relationships—with its own primary key (`appointment_id`) and extra attributes (`appointment_date`, `appointment_time`, `status`, `notes`). Because a user can book the *same* service multiple times on different dates, it needs its own surrogate PK (`appointment_id`) rather than a composite PK of `(user_id, service_id)`.

**Q3: Why does `services` have `is_active` instead of just deleting old services?**
> `appointments.service_id` has a foreign key referencing `services.service_id` with `ON DELETE NO ACTION`. If we deleted a service that already has historical appointments, MySQL would block the deletion (or we would lose booking history). Setting `is_active = 0` hides it from new bookings while preserving past records.

**Q4: Why did you use `DECIMAL(10,2)` for `price` and `amount` instead of `FLOAT` or `DOUBLE`?**
> `FLOAT` and `DOUBLE` use binary floating-point arithmetic, which can introduce tiny rounding errors (e.g., `199.99` becoming `199.98999...`). `DECIMAL(10,2)` stores exact base-10 values up to 10 total digits with 2 decimal places, which is standard for financial/currency columns.

**Q5: Why doesn't `personal_access_tokens` have a foreign key to `users`?**
> It is created by Laravel Sanctum using a polymorphic pattern (`tokenable_type` + `tokenable_id`) so any model type can own tokens. Because `tokenable_type` can vary and `tokenable_id` is `bigint unsigned` (while `users.user_id` is `int`), the relationship is enforced by Laravel's Eloquent `HasApiTokens` trait rather than a MySQL foreign key.

**Q6: Should `migrations` be included in the business ERD?**
> Usually, a conceptual or business ERD excludes `migrations` (and often `personal_access_tokens`) because they are framework/infrastructure tables rather than business entities. In our documentation, we include them in the full physical schema diagram for completeness and clearly label `migrations` as a standalone Laravel metadata table.

**Q7: What happens if someone tries to delete a `user` who already has `appointments`?**
> All three foreign keys in `carwash_db` use `ON DELETE NO ACTION` and `ON UPDATE NO ACTION` (MySQL's default restrictive behavior). MySQL will reject deleting a user or service that is still referenced by `appointments`, protecting referential integrity.
