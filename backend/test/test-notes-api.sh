#!/bin/bash

# Notes CRUD API Test Script
# Replace BASE_URL and TOKEN with your actual values

BASE_URL="http://localhost:3001/api"
# Get this token from a successful signin response
TOKEN="your-jwt-token-here"

echo "=== Testing Notes CRUD API ==="

# 1. Create a note
echo -e "\n1. Creating a note..."
CREATE_RESPONSE=$(curl -s -X POST "$BASE_URL/notes" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Note",
    "content": "This is a test note for the CRUD API"
  }')
echo "$CREATE_RESPONSE" | jq .

# Extract note ID from response (adjust based on response format)
NOTE_ID=$(echo "$CREATE_RESPONSE" | jq -r '.data.id')
echo "Created note ID: $NOTE_ID"

# 2. Get all notes
echo -e "\n2. Listing all notes..."
curl -s -X GET "$BASE_URL/notes" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 3. Get a single note
echo -e "\n3. Getting single note..."
curl -s -X GET "$BASE_URL/notes/$NOTE_ID" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 4. Update a note
echo -e "\n4. Updating the note..."
curl -s -X PUT "$BASE_URL/notes/$NOTE_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Test Note",
    "content": "This is the updated content"
  }' | jq .

# 5. List notes with pagination
echo -e "\n5. Listing notes with pagination (limit=10, offset=0)..."
curl -s -X GET "$BASE_URL/notes?limit=10&offset=0&sortBy=created_at&sortOrder=desc" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 6. Delete a note
echo -e "\n6. Deleting the note..."
curl -s -X DELETE "$BASE_URL/notes/$NOTE_ID" \
  -H "Authorization: Bearer $TOKEN" | jq .

# 7. Verify deletion (should get 404)
echo -e "\n7. Verifying deletion (should fail with 404)..."
curl -s -X GET "$BASE_URL/notes/$NOTE_ID" \
  -H "Authorization: Bearer $TOKEN" | jq .

echo -e "\n=== Test Complete ==="
