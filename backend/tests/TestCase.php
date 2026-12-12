<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\DB;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    private const REQUIRED_TEST_DATABASE = 'carwash_db_test';

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertUsingMySqlTestDatabase();
    }

    protected function setUpTraits()
    {
        $this->assertUsingMySqlTestDatabase();

        return parent::setUpTraits();
    }

    /**
     * Abort immediately if tests are not connected to the isolated MySQL test database.
     */
    protected function assertUsingMySqlTestDatabase(): void
    {
        $connection = DB::connection();
        $driver = $connection->getDriverName();

        if ($driver !== 'mysql') {
            throw new RuntimeException(
                "Unsafe test database driver '{$driver}'. Expected 'mysql'."
            );
        }

        $configuredDatabase = $connection->getDatabaseName();

        if ($configuredDatabase !== self::REQUIRED_TEST_DATABASE) {
            throw new RuntimeException(
                "Unsafe test database '{$configuredDatabase}'. Expected '" . self::REQUIRED_TEST_DATABASE . "'."
            );
        }

        $activeDatabase = DB::scalar('SELECT DATABASE()');

        if ($activeDatabase !== self::REQUIRED_TEST_DATABASE) {
            throw new RuntimeException(
                "Unsafe active MySQL schema '{$activeDatabase}'. Expected '" . self::REQUIRED_TEST_DATABASE . "'."
            );
        }
    }
}
