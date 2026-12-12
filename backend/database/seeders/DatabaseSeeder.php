<?php

namespace Database\Seeders;

use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Administrator account. CHANGE THIS PASSWORD after your first login.
        $admin = User::firstOrNew(['email' => 'admin@carwash.test']);
        $admin->forceFill([
            'name' => 'Administrator',
            'phone' => '0000000000',
            'role' => 'admin',
            'password' => 'Admin12345', // hashed automatically by the User model
        ])->save();

        $services = [
            ['name' => 'Basic Exterior Wash', 'description' => 'Hand wash, rinse and towel dry of the outside of your car.', 'price' => 10, 'duration_minutes' => 30],
            ['name' => 'Interior Vacuum & Wipe', 'description' => 'Full vacuum of seats and carpets, dashboard and door panels wiped down.', 'price' => 15, 'duration_minutes' => 40],
            ['name' => 'Full Wash', 'description' => 'Exterior wash plus interior vacuum, windows and tire shine.', 'price' => 22, 'duration_minutes' => 60],
            ['name' => 'Engine Bay Cleaning', 'description' => 'Careful degrease and rinse of the engine compartment.', 'price' => 18, 'duration_minutes' => 45],
            ['name' => 'Wax & Polish', 'description' => 'Machine polish and protective wax coat for a deep shine.', 'price' => 35, 'duration_minutes' => 90],
            ['name' => 'Premium Detailing', 'description' => 'Complete inside and out detailing including clay bar, polish and interior conditioning.', 'price' => 80, 'duration_minutes' => 180],
        ];

        foreach ($services as $service) {
            Service::firstOrCreate(['name' => $service['name']], $service);
        }
    }
}
