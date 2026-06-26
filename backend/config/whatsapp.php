<?php

return [
    'token' => env('WHATSAPP_TOKEN'),
    'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID'),
    'verify_token' => env('WHATSAPP_VERIFY_TOKEN'),
    'api_url' => env('WHATSAPP_API', 'https://graph.facebook.com/v23.0'),
    'language_code' => env('WHATSAPP_LANGUAGE_CODE', 'en_US'),
    'template_booking_confirmation' => env('WHATSAPP_TEMPLATE_BOOKING_CONFIRMATION', 'booking_confirmation'),
    'test_template' => env('WHATSAPP_TEST_TEMPLATE', 'hello_world'),
];
