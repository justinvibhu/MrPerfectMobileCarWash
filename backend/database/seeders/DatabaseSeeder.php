<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\Employee;
use App\Models\Service;
use App\Models\Slot;
use App\Models\VehicleCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@mrperfect.test'],
            ['name' => 'Super Admin', 'mobile' => '+96890000000', 'role' => 'super_admin', 'is_active' => true, 'password' => Hash::make('password')]
        );

        collect([
            ['name' => 'Exterior Wash', 'arabic_name' => 'غسيل خارجي', 'description' => 'Full exterior foam wash, rinse and hand dry.', 'duration_minutes' => 30, 'price' => 5.000],
            ['name' => 'Interior Cleaning', 'arabic_name' => 'تنظيف داخلي', 'description' => 'Vacuum, dashboard wipe-down, windows and floor mats.', 'duration_minutes' => 45, 'price' => 8.000],
            ['name' => 'Full Detailing', 'arabic_name' => 'تلميع شامل', 'description' => 'Complete interior and exterior detail.', 'duration_minutes' => 180, 'price' => 25.000],
            ['name' => 'Premium Wash', 'arabic_name' => 'غسيل مميز', 'description' => 'Foam wash, hand wax and interior refresh.', 'duration_minutes' => 90, 'price' => 15.000],
            ['name' => 'Engine Cleaning', 'arabic_name' => 'تنظيف المحرك', 'description' => 'Safe engine bay degreasing and rinse.', 'duration_minutes' => 60, 'price' => 12.000],
        ])->each(fn ($service) => Service::query()->updateOrCreate(['name' => $service['name']], $service + ['is_active' => true]));

        collect(['Sedan', 'SUV', 'Pickup', 'Luxury', 'Van'])
            ->each(fn ($name) => VehicleCategory::query()->updateOrCreate(['name' => $name], ['is_active' => true]));

        $employees = collect([
            ['name' => 'Mohammed Al-Amri', 'mobile' => '+96891234567', 'email' => 'mohammed@mrperfect.test', 'status' => 'active'],
            ['name' => 'Ali Al-Harthi', 'mobile' => '+96892345678', 'email' => 'ali@mrperfect.test', 'status' => 'active'],
            ['name' => 'Hassan Al-Farsi', 'mobile' => '+96893456789', 'email' => 'hassan@mrperfect.test', 'status' => 'active'],
        ])->map(fn ($employee) => Employee::query()->updateOrCreate(['email' => $employee['email']], $employee));

        $customers = collect([
            ['name' => 'Ahmed Al-Rashidi', 'mobile' => '+96891112222', 'email' => 'ahmed@example.com', 'address' => 'Muscat'],
            ['name' => 'Fatima Al-Balushi', 'mobile' => '+96892223333', 'email' => 'fatima@example.com', 'address' => 'Seeb'],
            ['name' => 'Khalid Al-Mawali', 'mobile' => '+96893334444', 'email' => 'khalid@example.com', 'address' => 'Bausher'],
        ])->map(fn ($customer) => Customer::query()->updateOrCreate(['mobile' => $customer['mobile']], $customer));

        $slots = collect([
            ['date' => today()->toDateString(), 'start_time' => '09:00', 'end_time' => '10:00', 'capacity' => 3],
            ['date' => today()->toDateString(), 'start_time' => '10:30', 'end_time' => '11:30', 'capacity' => 2],
            ['date' => today()->addDay()->toDateString(), 'start_time' => '14:00', 'end_time' => '15:00', 'capacity' => 4],
        ])->map(fn ($slot) => Slot::query()->updateOrCreate(
            ['date' => $slot['date'], 'start_time' => $slot['start_time'], 'end_time' => $slot['end_time']],
            $slot + ['available_slots' => $slot['capacity'], 'is_active' => true]
        ));

        if (Booking::query()->doesntExist()) {
            Booking::query()->create([
                'booking_number' => 'BK-DEMO-0001',
                'customer_id' => $customers[0]->id,
                'service_id' => Service::query()->where('name', 'Premium Wash')->value('id'),
                'vehicle_category_id' => VehicleCategory::query()->where('name', 'SUV')->value('id'),
                'slot_id' => $slots[0]->id,
                'assigned_employee_id' => $employees[0]->id,
                'status' => 'assigned',
                'amount' => 15.000,
                'timeline' => [['action' => 'created', 'user_id' => $admin->id, 'at' => now()->toISOString()]],
            ]);
        }
    }
}
