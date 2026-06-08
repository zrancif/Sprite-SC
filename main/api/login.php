<?php
$pdo = new PDO("mysql:host=localhost;dbname=ssc_auth", "root", "");
$data = json_decode(file_get_contents('php://input'));
$stmt = $pdo->prepare("SELECT * FROM users WHERE username=? AND password=?");
$stmt->execute([$data->username, $data->password]);
$user = $stmt->fetch();
echo json_encode([
    'success' => $user ? true : false,
    'message' => $user ? 'Login successful' : 'Invalid credentials'
]);
?>