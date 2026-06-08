<?php
$pdo = new PDO("mysql:host=localhost;dbname=ssc_auth", "root", "");
$data = json_decode(file_get_contents('php://input'));
$stmt = $pdo->prepare("INSERT INTO users (username, password) VALUES (?, ?)");
echo json_encode(['success' => $stmt->execute([$data->username, $data->password])]);
?>