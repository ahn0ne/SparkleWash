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
        $this->ensureColumnExists('appointments', 'status');
        $this->ensureExpectedColumnState("enum('pending','confirmed','completed','cancelled')", 'pending');

        if (DB::table('appointments')->whereNotNull('status')->whereNotIn('status', ['pending', 'confirmed', 'completed', 'cancelled'])->exists()) {
            throw new RuntimeException(
                'Preflight failed: appointments.status contains unexpected values outside [pending, confirmed, completed, cancelled].'
            );
        }

        DB::statement("ALTER TABLE `appointments` MODIFY COLUMN `status` ENUM('pending', 'confirmed', 'in_progress', 'completed', 'cancelled') NULL DEFAULT 'pending'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->ensureSupportedDriver();
        $this->ensureColumnExists('appointments', 'status');
        $this->ensureExpectedColumnState("enum('pending','confirmed','in_progress','completed','cancelled')", 'pending');

        if (DB::table('appointments')->where('status', 'in_progress')->exists()) {
            throw new RuntimeException(
                'Cannot rollback migration: one or more appointments still have status "in_progress". Update or complete them before rolling back.'
            );
        }

        DB::statement("ALTER TABLE `appointments` MODIFY COLUMN `status` ENUM('pending', 'confirmed', 'completed', 'cancelled') NULL DEFAULT 'pending'");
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
            ['appointments', 'status']
        );

        if (! $column) {
            throw new RuntimeException('Preflight failed: unable to inspect appointments.status column metadata.');
        }

        $normalizedActual = strtolower(preg_replace('/\s+/', '', (string) $column->COLUMN_TYPE));
        $normalizedExpected = strtolower(preg_replace('/\s+/', '', $expectedType));

        if ($normalizedActual !== $normalizedExpected) {
            throw new RuntimeException(
                "Preflight failed: expected appointments.status to be {$expectedType}, found '{$column->COLUMN_TYPE}'."
            );
        }

        if ($column->IS_NULLABLE !== 'YES' || $column->COLUMN_DEFAULT !== $expectedDefault) {
            throw new RuntimeException(
                "Preflight failed: expected appointments.status nullability YES and default '{$expectedDefault}', found IS_NULLABLE='{$column->IS_NULLABLE}' and COLUMN_DEFAULT='" . ($column->COLUMN_DEFAULT ?? 'NULL') . "'."
            );
        }
    }
};
