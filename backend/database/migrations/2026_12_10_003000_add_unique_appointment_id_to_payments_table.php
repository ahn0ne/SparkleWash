<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLE = 'payments';
    private const COLUMN = 'appointment_id';
    private const UNIQUE_INDEX = 'payments_appointment_id_unique';
    private const LEGACY_INDEX = 'appointment_id';

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $this->ensureSupportedDriver();
        $this->ensureColumnState();

        if (DB::table(self::TABLE)->whereNull(self::COLUMN)->exists()) {
            throw new RuntimeException(
                'Preflight failed: payments.appointment_id contains NULL values.'
            );
        }

        $hasDuplicates = DB::table(self::TABLE)
            ->select(self::COLUMN)
            ->groupBy(self::COLUMN)
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($hasDuplicates) {
            throw new RuntimeException(
                'Preflight failed: duplicate appointment_id values exist in payments.'
            );
        }

        $uniqueIndex = $this->inspectIndex(self::TABLE, self::UNIQUE_INDEX);
        $legacyIndex = $this->inspectIndex(self::TABLE, self::LEGACY_INDEX);

        if ($uniqueIndex !== null && (! $uniqueIndex['is_unique'] || $uniqueIndex['columns'] !== [self::COLUMN])) {
            throw new RuntimeException(
                "Preflight failed: existing index '" . self::UNIQUE_INDEX . "' does not match UNIQUE (" . self::COLUMN . ').'
            );
        }

        if ($legacyIndex !== null && ($legacyIndex['is_unique'] || $legacyIndex['columns'] !== [self::COLUMN])) {
            throw new RuntimeException(
                "Preflight failed: existing index '" . self::LEGACY_INDEX . "' has unexpected structure and will not be dropped."
            );
        }

        if ($uniqueIndex === null) {
            // Add unique index first so FK payments_ibfk_1 stays valid.
            DB::statement('ALTER TABLE `' . self::TABLE . '` ADD UNIQUE INDEX `' . self::UNIQUE_INDEX . '` (`' . self::COLUMN . '`)');
        }

        if ($legacyIndex !== null) {
            DB::statement('ALTER TABLE `' . self::TABLE . '` DROP INDEX `' . self::LEGACY_INDEX . '`');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->ensureSupportedDriver();
        $this->ensureColumnState();

        $uniqueIndex = $this->inspectIndex(self::TABLE, self::UNIQUE_INDEX);
        $legacyIndex = $this->inspectIndex(self::TABLE, self::LEGACY_INDEX);

        if ($legacyIndex !== null && ($legacyIndex['is_unique'] || $legacyIndex['columns'] !== [self::COLUMN])) {
            throw new RuntimeException(
                "Rollback preflight failed: existing index '" . self::LEGACY_INDEX . "' has unexpected structure."
            );
        }

        if ($uniqueIndex !== null && (! $uniqueIndex['is_unique'] || $uniqueIndex['columns'] !== [self::COLUMN])) {
            throw new RuntimeException(
                "Rollback preflight failed: index '" . self::UNIQUE_INDEX . "' has unexpected structure."
            );
        }

        if ($legacyIndex === null) {
            // Restore legacy index first so FK payments_ibfk_1 stays valid.
            DB::statement('ALTER TABLE `' . self::TABLE . '` ADD INDEX `' . self::LEGACY_INDEX . '` (`' . self::COLUMN . '`)');
        }

        if ($uniqueIndex !== null) {
            DB::statement('ALTER TABLE `' . self::TABLE . '` DROP INDEX `' . self::UNIQUE_INDEX . '`');
        }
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

    private function ensureColumnState(): void
    {
        if (! Schema::hasTable(self::TABLE) || ! Schema::hasColumn(self::TABLE, self::COLUMN)) {
            throw new RuntimeException(
                'Expected table `' . self::TABLE . '` and column `' . self::COLUMN . '` do not exist.'
            );
        }

        $column = DB::selectOne(
            'SELECT IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
            [self::TABLE, self::COLUMN]
        );

        if (! $column || $column->IS_NULLABLE !== 'NO') {
            throw new RuntimeException(
                'Preflight failed: expected payments.appointment_id to be NOT NULL.'
            );
        }
    }

    /**
     * @return array{is_unique: bool, columns: list<string>}|null
     */
    private function inspectIndex(string $table, string $indexName): ?array
    {
        $rows = DB::select(
            'SELECT NON_UNIQUE, COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? ORDER BY SEQ_IN_INDEX',
            [$table, $indexName]
        );

        if (empty($rows)) {
            return null;
        }

        return [
            'is_unique' => ((int) $rows[0]->NON_UNIQUE) === 0,
            'columns' => array_map(static fn ($row) => (string) $row->COLUMN_NAME, $rows),
        ];
    }
};
