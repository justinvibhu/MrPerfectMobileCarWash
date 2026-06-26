<?php

namespace App\Http\Controllers;

use App\Services\WhatsAppService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class WhatsAppController extends Controller
{
    public function __construct(private WhatsAppService $whatsappService) {}

    public function send(Request $request): JsonResponse
    {
        $request->validate([
            'phone' => ['required', 'string'],
            'template' => ['sometimes', 'string'],
            'parameters' => ['sometimes', 'array'],
        ]);

        $phone = preg_replace('/\D+/', '', $request->input('phone'));
        $template = $request->input('template', config('whatsapp.test_template'));
        $parameters = $request->input('parameters', []);

        try {
            $response = $this->whatsappService->sendTemplate($phone, $template, $parameters);

            return response()->json([
                'success' => true,
                'status' => $response->status(),
                'body' => $response->json(),
            ]);
        } catch (\Throwable $e) {
            Log::error('WhatsApp send failed', [
                'error' => $e->getMessage(),
                'phone' => $phone,
                'template' => $template,
                'parameters' => $parameters,
            ]);

            return response()->json(['success' => false, 'message' => 'WhatsApp send failed'], 500);
        }
    }
}
