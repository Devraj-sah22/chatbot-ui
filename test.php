<?php
echo "<!DOCTYPE html>";
echo "<html>";
echo "<head><title>PHP Test</title></head>";
echo "<body>";
echo "<h1>PHP Server Test</h1>";
echo "<p>PHP Version: " . phpversion() . "</p>";
echo "<p>cURL Enabled: " . (function_exists('curl_version') ? 'Yes' : 'No') . "</p>";
echo "<p>Server Time: " . date('Y-m-d H:i:s') . "</p>";
echo "<p>Memory Limit: " . ini_get('memory_limit') . "</p>";
echo "<p>Max Execution Time: " . ini_get('max_execution_time') . " seconds</p>";
echo "<h2>Test Chatbot API</h2>";
echo "<button onclick='testChatbot()'>Test Chatbot</button>";
echo "<div id='result'></div>";
echo "<script>
function testChatbot() {
    fetch('chatbot.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            ai_model: 'chatgpt',
            message: 'Hello, are you working?',
            api_key: 'test-key',
            history: []
        })
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('result').innerHTML = 
            '<h3>Response:</h3>' +
            '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
    })
    .catch(error => {
        document.getElementById('result').innerHTML = 
            '<h3>Error:</h3>' + error.message;
    });
}
</script>";
echo "</body>";
echo "</html>";
?>