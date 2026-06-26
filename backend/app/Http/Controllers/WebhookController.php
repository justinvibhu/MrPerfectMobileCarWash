<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use App\Models\ConversationState;
use App\Models\Service;
use App\Models\VehicleCategory;
use App\Models\Slot;
use App\Models\Customer;
use App\Services\WhatsAppService;
use App\Services\BookingService;


class WebhookController extends Controller
{
    public function handle(Request $request)
    {
        if ($request->isMethod('get')) {
            $mode = $this->getWebhookParam($request, 'hub.mode');
            $verifyToken = $this->getWebhookParam($request, 'hub.verify_token');
            $challenge = $this->getWebhookParam($request, 'hub.challenge');

            Log::info('WhatsApp webhook verification request', [
                'query' => $request->query->all(),
                'mode' => $mode,
                'verify_token' => $verifyToken,
                'challenge' => $challenge,
                'expected_verify_token' => config('whatsapp.verify_token'),
            ]);

            if ($mode === 'subscribe' && $verifyToken === config('whatsapp.verify_token')) {
                return response($challenge, 200);
            }

            return response('Forbidden', 403);
        }

        Log::info('WhatsApp webhook event received', $request->all());

        // Parse incoming message (support standard WhatsApp webhook structure)
        $messages = $request->input('entry.0.changes.0.value.messages') ?? $request->input('messages');
        if (! $messages || ! is_array($messages)) {
            return response('EVENT_RECEIVED', 200);
        }

        $msg = $messages[0];
        $from = $msg['from'] ?? ($msg['wa_id'] ?? null);
        $text = $msg['text']['body'] ?? ($msg['body'] ?? null);

        if (! $from) {
            Log::warning('WhatsApp message missing from field', ['msg' => $msg]);
            return response('EVENT_RECEIVED', 200);
        }

        $phone = preg_replace('/\D+/', '', $from);

        $wh = new WhatsAppService();

        // Load or create conversation state
        $state = ConversationState::firstOrCreate(
            ['phone' => $phone],
            ['state' => null, 'data' => null]
        );

        $current = $state->state;
        $input = trim((string) ($text ?? ''));
        $normalizedInput = strtolower($input);

        // Helper to send numbered list
        $sendList = function (array $items) use ($wh, $phone) {
            $lines = [];
            foreach ($items as $i => $item) {
                $lines[] = ($i + 1) . "️⃣ " . $item;
            }
            $body = implode("\n", $lines);
            $wh->sendText($phone, $body);
        };

        $sendServiceMenu = function () use ($wh, $phone, $state) {
            $services = Service::query()->where('is_active', true)->get()->pluck('name')->toArray();
            if (empty($services)) {
                $wh->sendText($phone, 'Sorry, no services are available right now.');
                return;
            }

            $body = "👋 Welcome to My Mobile Car Wash!\n\n";
            $body .= "Here are our available services:\n";
            $body .= implode("\n", array_map(fn($i,$n)=>($i+1).". $n", array_keys($services), $services));
            $wh->sendText($phone, $body);

            $state->state = 'STEP_SERVICE';
            $state->data = [];
            $state->save();
        };

        if (preg_match('/\b(hi|hello|hey|good morning|good afternoon|good evening)\b/i', $input)) {
            $sendServiceMenu();
            return response('EVENT_RECEIVED', 200);
        }

        // State machine
        if (! $current) {
            // Send services
            $services = Service::query()->where('is_active', true)->get()->pluck('name')->toArray();
            if (empty($services)) {
                $wh->sendText($phone, 'Sorry, no services are available right now.');
                return response('EVENT_RECEIVED', 200);
            }

            $body = "👋 Welcome to Mr. Perfect Mobile Car Wash. Please choose a service:\n";
            $body .= implode("\n", array_map(fn($i,$n)=>($i+1).". $n", array_keys($services), $services));
            $wh->sendText($phone, $body);

            $state->state = 'STEP_SERVICE';
            $state->data = [];
            $state->save();

            return response('EVENT_RECEIVED', 200);
        }

        if ($current === 'STEP_SERVICE') {
            $services = Service::query()->where('is_active', true)->get();
            $index = (int) $input - 1;
            if (! isset($services[$index])) {
                $wh->sendText($phone, 'Invalid selection. Reply with the service number.');
                return response('EVENT_RECEIVED', 200);
            }
            $service = $services[$index];
            $data = $state->data ?? [];
            $data['service_id'] = $service->id;
            $state->data = $data;
            $state->state = 'STEP_VEHICLE';
            $state->save();

            // send vehicles
            $vehicles = VehicleCategory::query()->where('is_active', true)->get()->pluck('name')->toArray();
            $body = "Great! Choose your vehicle:\n" . implode("\n", array_map(fn($i,$n)=>($i+1).". $n", array_keys($vehicles), $vehicles));
            $wh->sendText($phone, $body);

            return response('EVENT_RECEIVED', 200);
        }

        if ($current === 'STEP_VEHICLE') {
            $vehicles = VehicleCategory::query()->where('is_active', true)->get();
            $index = (int) $input - 1;
            if (! isset($vehicles[$index])) {
                $wh->sendText($phone, 'Invalid selection. Reply with the vehicle number.');
                return response('EVENT_RECEIVED', 200);
            }
            $vehicle = $vehicles[$index];
            $data = $state->data ?? [];
            $data['vehicle_category_id'] = $vehicle->id;
            $state->data = $data;
            $state->state = 'STEP_DATE';
            $state->save();

            $body = "Please select a date:\n1. Today\n2. Tomorrow\n3. Choose another date";
            $wh->sendText($phone, $body);
            return response('EVENT_RECEIVED', 200);
        }

        if ($current === 'STEP_DATE') {
            $data = $state->data ?? [];
            if ($input === '1') {
                $date = today()->toDateString();
            } elseif ($input === '2') {
                $date = today()->addDay()->toDateString();
            } elseif ($input === '3') {
                $state->state = 'STEP_DATE_MANUAL';
                $state->save();
                $wh->sendText($phone, 'Please reply with a date in YYYY-MM-DD format.');
                return response('EVENT_RECEIVED', 200);
            } else {
                // maybe manual date provided
                $date = $input;
            }

            $data['date'] = $date;
            $state->data = $data;
            $state->state = 'STEP_SLOT';
            $state->save();

            // list available slots
            $slots = Slot::query()->whereDate('date', $date)->where('available_slots', '>', 0)->get();
            if ($slots->isEmpty()) {
                $wh->sendText($phone, 'No slots available for that date. Please choose another date.');
                $state->state = 'STEP_DATE';
                $state->save();
                return response('EVENT_RECEIVED', 200);
            }

            $lines = [];
            foreach ($slots as $i => $s) {
                $lines[] = ($i + 1) . ". " . ($s->start_time instanceof \DateTime ? $s->start_time->format('H:i') : $s->start_time);
            }
            $wh->sendText($phone, "Available slots:\n" . implode("\n", $lines));
            return response('EVENT_RECEIVED', 200);
        }

        if ($current === 'STEP_DATE_MANUAL') {
            $date = $input;
            $data = $state->data ?? [];
            $data['date'] = $date;
            $state->data = $data;
            $state->state = 'STEP_SLOT';
            $state->save();

            $slots = Slot::query()->whereDate('date', $date)->where('available_slots', '>', 0)->get();
            if ($slots->isEmpty()) {
                $wh->sendText($phone, 'No slots available for that date. Please choose another date.');
                $state->state = 'STEP_DATE';
                $state->save();
                return response('EVENT_RECEIVED', 200);
            }

            $lines = [];
            foreach ($slots as $i => $s) {
                $lines[] = ($i + 1) . ". " . ($s->start_time instanceof \DateTime ? $s->start_time->format('H:i') : $s->start_time);
            }
            $wh->sendText($phone, "Available slots:\n" . implode("\n", $lines));
            return response('EVENT_RECEIVED', 200);
        }

        if ($current === 'STEP_SLOT') {
            $date = $state->data['date'] ?? null;
            $slots = Slot::query()->whereDate('date', $date)->where('available_slots', '>', 0)->get();
            $index = (int) $input - 1;
            if (! isset($slots[$index])) {
                $wh->sendText($phone, 'Invalid slot selection. Reply with the slot number.');
                return response('EVENT_RECEIVED', 200);
            }
            $slot = $slots[$index];
            $data = $state->data ?? [];
            $data['slot_id'] = $slot->id;
            $state->data = $data;
            $state->state = 'STEP_CONFIRM';
            $state->save();

            // summarize
            $service = Service::find($data['service_id']);
            $vehicle = VehicleCategory::find($data['vehicle_category_id']);
            $summary = "Booking Summary:\nService: " . ($service->name ?? '') . "\nVehicle: " . ($vehicle->name ?? '') . "\nDate: " . ($data['date'] ?? '') . "\nTime: " . ($slot->start_time instanceof \DateTime ? $slot->start_time->format('H:i') : $slot->start_time) . "\nReply YES to confirm.";
            $wh->sendText($phone, $summary);
            return response('EVENT_RECEIVED', 200);
        }

        if ($current === 'STEP_CONFIRM') {
            if (strtoupper($input) === 'YES' || strtoupper($input) === 'Y') {
                // create or find customer
                $customer = Customer::firstOrCreate(['mobile' => $phone], ['name' => 'WhatsApp User']);

                $data = $state->data ?? [];
                $bookingData = [
                    'customer_id' => $customer->id,
                    'service_id' => $data['service_id'],
                    'vehicle_category_id' => $data['vehicle_category_id'],
                    'slot_id' => $data['slot_id'],
                ];

                $bookingService = new BookingService();
                $booking = $bookingService->create($bookingData, null);

                $wh->sendText($phone, "✅ Booking Confirmed. Booking ID: " . $booking->booking_number);

                // send template confirmation if configured
                try {
                    $wa = new WhatsAppService();
                    $resp = $wa->sendBookingConfirmation($booking);
                    Log::info('WhatsApp booking confirmation sent', [
                        'booking_id' => $booking->id,
                        'phone' => $phone,
                        'status' => $resp?->status(),
                        'body' => $resp?->json(),
                    ]);
                } catch (\Throwable $e) {
                    Log::error('Failed to send booking confirmation', ['error' => $e->getMessage()]);
                }

                // clear state
                $state->delete();

                return response('EVENT_RECEIVED', 200);
            }

            $wh->sendText($phone, 'Booking cancelled. Reply Hi to start again.');
            $state->delete();
            return response('EVENT_RECEIVED', 200);
        }

        return response('EVENT_RECEIVED', 200);
    }

    protected function getWebhookParam(Request $request, string $name): ?string
    {
        return $request->query->get($name) ?? $request->query->get(str_replace('.', '_', $name));
    }
}
