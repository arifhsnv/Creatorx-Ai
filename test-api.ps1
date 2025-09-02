# -------------------------
# CreatorX.ai API Test Script
# -------------------------

# 1️⃣ User yarat
$userBody = @{
    email = "testuser@example.com"
    fullName = "Test User"
    timezone = "Asia/Baku"
    marketingOptIn = $true
} | ConvertTo-Json -Depth 5

$userResponse = Invoke-RestMethod -Method POST -Uri "http://localhost:3000/src/app/api/user" -Body $userBody -ContentType "application/json"
Write-Host "✅ User yaradıldı, ID:" $userResponse.id

# 2️⃣ Project event yarat
$projectBody = @{ userId = $userResponse.id } | ConvertTo-Json -Depth 5
$projectResponse = Invoke-RestMethod -Method POST -Uri "http://localhost:3000/src/app/api/project" -Body $projectBody -ContentType "application/json"
Write-Host "✅ Project event yaradıldı"

# 3️⃣ Publish event trigger
$publishBody = @{ userId = $userResponse.id } | ConvertTo-Json -Depth 5
$publishResponse = Invoke-RestMethod -Method POST -Uri "http://localhost:3000src/app//api/publish" -Body $publishBody -ContentType "application/json"
Write-Host "✅ Publish event trigger edildi"
