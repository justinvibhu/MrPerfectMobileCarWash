<?php

namespace App\Services;

use App\Models\Booking;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Client\Response;

class WhatsAppService
{
    public function sendBookingConfirmation(Booking $booking): ?Response
    {
        $phone = $this->normalizePhone($booking->customer?->mobile);

        if (! $phone) {
            Log::warning('WhatsApp booking confirmation skipped; missing customer mobile', [
                'booking_id' => $booking->id,
                'customer_id' => $booking->customer_id,
            ]);

            return null;
        }

        return $this->sendTemplate(
            $phone,
            config('whatsapp.template_booking_confirmation'),
            $this->bookingTemplateParameters($booking)
        );
    }

    public function sendTemplate(string $phone, string $templateName, array $parameters = []): Response
    {
        $template = [
            'name' => $templateName,
            'language' => [
                'code' => config('whatsapp.language_code'),
            ],
        ];

        if (! empty($parameters)) {
            $template['components'] = [[
                'type' => 'body',
                'parameters' => array_map(
                    fn (string $text) => ['type' => 'text', 'text' => $text],
                    $parameters
                ),
            ]];
        }

        try {
            Log::info('WhatsApp sending template', ['to' => $phone, 'template' => $templateName, 'parameters' => $parameters]);
            $resp = Http::withToken(config('whatsapp.token'))
                ->post($this->messagesEndpoint(), [
                    'messaging_product' => 'whatsapp',
                    'to' => $phone,
                    'type' => 'template',
                    'template' => $template,
                ]);

            Log::info('WhatsApp template response', ['status' => $resp->status(), 'body' => $resp->body()]);

            return $resp;
        } catch (\Throwable $e) {
            Log::error('WhatsApp template send failed', ['error' => $e->getMessage()]);
            throw $e;
        }
    }

    protected function messagesEndpoint(): string
    {
        return rtrim(config('whatsapp.api_url'), '/') . '/' . config('whatsapp.phone_number_id') . '/messages';
    }

    protected function normalizePhone(?string $phone): ?string
    {
        if (! $phone) {
            return null;
        }

        $normalized = preg_replace('/\D+/', '', $phone);

        return $normalized !== '' ? $normalized : null;
    }

    protected function bookingTemplateParameters(Booking $booking): array
    {
        return [
            $booking->customer->name ?? 'Customer',
            $booking->booking_number,
            $booking->service->name ?? '',
            $booking->vehicleCategory->name ?? '',
            optional($booking->slot)->date?->format('Y-m-d') ?? '',
            optional($booking->slot)->start_time?->format('H:i') ?? '',
        ];
    }

    public function sendText(string $phone, string $body)
    {
        try {
            Log::info('WhatsApp sending text', ['to' => $phone, 'body' => $body]);
            $resp = Http::withToken(config('whatsapp.token'))
                ->post($this->messagesEndpoint(), [
                    'messaging_product' => 'whatsapp',
                    'to' => $phone,
                    'type' => 'text',
                    'text' => [
                        'body' => $body,
                    ],
                ]);

            Log::info('WhatsApp text response', ['status' => $resp->status(), 'body' => $resp->body()]);

            return $resp;
        } catch (\Throwable $e) {
            Log::error('WhatsApp text send failed', ['error' => $e->getMessage()]);
            throw $e;
        }
    }
}
