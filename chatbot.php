<?php
// SIMPLE WORKING VERSION - Chatbot PHP Backend

// Allow CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'error' => 'Method not allowed. Use POST.'
    ]);
    exit();
}

// Get POST data
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Check if JSON is valid
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'Invalid JSON data'
    ]);
    exit();
}

// Validate required fields
$required = ['ai_model', 'message', 'api_key'];
foreach ($required as $field) {
    if (empty($data[$field])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => "Missing required field: $field"
        ]);
        exit();
    }
}

// Extract data
$aiModel = $data['ai_model'];
$message = $data['message'];
$apiKey = $data['api_key'];
$history = $data['history'] ?? [];

// Process based on AI model
try {
    if ($aiModel === 'chatgpt') {
        $response = processChatGPT($message, $apiKey, $history);
    } elseif ($aiModel === 'gemini') {
        $response = processGemini($message, $apiKey, $history);
    } else {
        throw new Exception('Invalid AI model selected');
    }
    
    echo json_encode([
        'success' => true,
        'content' => $response
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}

function processChatGPT($message, $apiKey, $history) {
    // Prepare messages
    $messages = [
        [
            'role' => 'system',
            'content' => 'You are a helpful AI assistant. Answer questions clearly and accurately.'
        ]
    ];
    
    // Add history
    foreach ($history as $msg) {
        $role = ($msg['sender'] === 'user') ? 'user' : 'assistant';
        $messages[] = [
            'role' => $role,
            'content' => $msg['message']
        ];
    }
    
    // Add current message
    $messages[] = [
        'role' => 'user',
        'content' => $message
    ];
    
    // Call OpenAI API
    $ch = curl_init();
    
    curl_setopt_array($ch, [
        CURLOPT_URL => 'https://api.openai.com/v1/chat/completions',
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey
        ],
        CURLOPT_POSTFIELDS => json_encode([
            'model' => 'gpt-3.5-turbo',
            'messages' => $messages,
            'max_tokens' => 1000,
            'temperature' => 0.7
        ]),
        CURLOPT_TIMEOUT => 30
    ]);
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);
    
    if ($error) {
        throw new Exception('Connection error: ' . $error);
    }
    
    if ($httpCode !== 200) {
        $errorData = json_decode($response, true);
        $errorMsg = $errorData['error']['message'] ?? "HTTP Error $httpCode";
        throw new Exception('OpenAI API Error: ' . $errorMsg);
    }
    
    $data = json_decode($response, true);
    
    if (!isset($data['choices'][0]['message']['content'])) {
        throw new Exception('Invalid response format from OpenAI');
    }
    
    return trim($data['choices'][0]['message']['content']);
}

function processGemini($message, $apiKey, $history) {
    // Prepare contents
    $contents = [];
    
    // Add history
    foreach ($history as $msg) {
        $role = ($msg['sender'] === 'user') ? 'user' : 'model';
        $contents[] = [
            'role' => $role,
            'parts' => [['text' => $msg['message']]]
        ];
    }
    
    // Add current message
    $contents[] = [
        'role' => 'user',
        'parts' => [['text' => $message]]
    ];
    
    // Call Gemini API
    $ch = curl_init();
    
    curl_setopt_array($ch, [
        CURLOPT_URL => "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=" . $apiKey,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json'
        ],
        CURLOPT_POSTFIELDS => json_encode([
            'contents' => $contents,
            'generationConfig' => [
                'maxOutputTokens' => 1000,
                'temperature' => 0.7
            ]
        ]),
        CURLOPT_TIMEOUT => 30
    ]);
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);
    
    if ($error) {
        throw new Exception('Connection error: ' . $error);
    }
    
    if ($httpCode !== 200) {
        $errorData = json_decode($response, true);
        $errorMsg = $errorData['error']['message'] ?? "HTTP Error $httpCode";
        throw new Exception('Gemini API Error: ' . $errorMsg);
    }
    
    $data = json_decode($response, true);
    
    if (!isset($data['candidates'][0]['content']['parts'][0]['text'])) {
        throw new Exception('Invalid response format from Gemini');
    }
    
    return trim($data['candidates'][0]['content']['parts'][0]['text']);
}
?>