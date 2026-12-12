<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $this->ensureSupportedDriver();
        $this->ensureColumnExists('users', 'role');
        $this->ensureExpectedColumnState("enum('customer','admin')", 'customer');

        if (DB::table('users')->whereNotNull('role')->whereNotIn('role', ['customer', 'admin'])->exists()) {
            throw new RuntimeException(
                'Preflight failed: users.role contains unexpected values outside [customer, admin].'
            );
        }

        DB::statement("ALTER TABLE `users` MODIFY COLUMN `role` ENUM('customer', 'admin', 'staff') NULL DEFAULT 'customer'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->ensureSupportedDriver();
        $this->ensureColumnExists('users', 'role');
        $this->ensureExpectedColumnState("enum('customer','admin','staff')", 'customer');

        if (DB::table('users')->where('role', 'staff')->exists()) {
            throw new RuntimeException(
                'Cannot rollback migration: one or more users still have role "staff". Reassign or remove staff accounts before rolling back.'
            );
        }

        DB::statement("ALTER TABLE `users` MODIFY COLUMN `role` ENUM('customer', 'admin') NULL DEFAULT 'customer'");
    }

    private function ensureSupportedDriver(): void
    {
        $driver = DB::getDriverName();

        if (! in_array($driver, ['mysql', 'mariadb'], true)) {
            throw new RuntimeException(
                "Unsupported database driver '{$driver}'. This migration requires MySQL or MariaDB."
            );
        }
    }

    private function ensureColumnExists(string $table, string $column): void
    {
        if (! Schema::hasTable($table) || ! Schema::hasColumn($table, $column)) {
            throw new RuntimeException(
                "Expected table '{$table}' and column '{$column}' do not exist."
            );
        }
    }

    private function ensureExpectedColumnState(string $expectedType, string $expectedDefault): void
    {
        $column = DB::selectOne(
            'SELECT COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
            ['users', 'role']
        );

        if (! $column) {
            throw new RuntimeException('Preflight failed: unable to inspect users.role column metadata.');
        }

        $normalizedActual = strtolower(preg_replace('/\s+/', '', (string) $column->COLUMN_TYPE));
        $normalizedExpected = strtolower(preg_replace('/\s+/', '', $expectedType));

        if ($normalizedActual !== $normalizedExpected) {
            throw new RuntimeException(
                "Preflight failed: expected users.role to be {$expectedType}, found '{$column->COLUMN_TYPE}'."
            );
        }

        if ($column->IS_NULLABLE !== 'YES' || $column->COLUMN_DEFAULT !== $expectedDefault) {
            throw new RuntimeException(
                "Preflight failed: expected users.role nullability YES and default '{$expectedDefault}', found IS_NULLABLE='{$column->IS_NULLABLE}' and COLUMN_DEFAULT='" . ($column->COLUMN_DEFAULT ?? 'NULL') . "'."
            );
        }
    }
};
