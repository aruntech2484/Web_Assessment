# Expense & Income Diary API - Testing Guide

This document is a comprehensive guide to testing the Transactions CRUD API. It outlines the available endpoints, methods, expected request bodies (payloads), validation rules, and sample JSON responses.

---

## 1. Authentication (Pre-requisite)
To test the transactions API, you must first log in to receive an authentication token (cookie/header).

* **Method**: `POST`
* **Endpoint**: `/auth/login`
* **Payload**:
  ```json
  {
    "email": "test@meblabs.com",
    "password": "testtest"
  }
  ```
* **Success Response (200 OK)**:
  Sets the `accessToken` cookie and returns user details.
  ```json
  {
    "id": "1",
    "email": "test@meblabs.com",
    "name": "Test User",
    "fullname": "Test User",
    "role": "user"
  }
  ```

---

## 2. Transactions API Endpoints

### A. Create Transaction (POST)
Creates a new expense or income transaction.

* **Method**: `POST`
* **Endpoint**: `/transactions`
* **Payload (Request Body)**:
  ```json
  {
    "type": "expense",             // Required: "income" or "expense"
    "amount": 150.00,              // Required: positive number (min 0.01)
    "description": "Team Dinner",  // Required: non-blank string
    "date": "2026-06-18T14:00:00.000Z" // Optional: defaults to current time
  }
  ```
* **Success Response (201 Created)**:
  ```json
  {
    "_id": "1781773007831",
    "userId": "1",
    "type": "expense",
    "amount": 150,
    "description": "Team Dinner",
    "date": "2026-06-18T14:00:00.000Z",
    "createdAt": "2026-06-18T14:01:00.000Z",
    "updatedAt": "2026-06-18T14:01:00.000Z"
  }
  ```

---

### B. List User Transactions (GET)
Retrieves all transactions belonging to the logged-in user.

* **Method**: `GET`
* **Endpoint**: `/transactions`
* **Success Response (200 OK)**:
  ```json
  [
    {
      "_id": "1781773007831",
      "userId": "1",
      "type": "expense",
      "amount": 150,
      "description": "Team Dinner",
      "date": "2026-06-18T14:00:00.000Z",
      "createdAt": "2026-06-18T14:01:00.000Z",
      "updatedAt": "2026-06-18T14:01:00.000Z"
    }
  ]
  ```

---

### C. Get Transaction by ID (GET)
Retrieves details of a single transaction entry. Enforces user ownership.

* **Method**: `GET`
* **Endpoint**: `/transactions/:id`
* **Success Response (200 OK)**:
  ```json
  {
    "_id": "1781773007831",
    "userId": "1",
    "type": "expense",
    "amount": 150,
    "description": "Team Dinner",
    "date": "2026-06-18T14:00:00.000Z"
  }
  ```

---

### D. Update Transaction (PATCH)
Updates specific fields of an existing transaction. Enforces user ownership and validation rules.

* **Method**: `PATCH`
* **Endpoint**: `/transactions/:id`
* **Payload (Request Body)**:
  *(You can pass any or all of the fields below)*
  ```json
  {
    "amount": 180.00,
    "description": "Team Dinner (with tip)"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "_id": "1781773007831",
    "userId": "1",
    "type": "expense",
    "amount": 180,
    "description": "Team Dinner (with tip)",
    "date": "2026-06-18T14:00:00.000Z",
    "createdAt": "2026-06-18T14:01:00.000Z",
    "updatedAt": "2026-06-18T14:05:00.000Z"
  }
  ```

---

### E. Delete Transaction (DELETE)
Removes a transaction record. Enforces user ownership.

* **Method**: `DELETE`
* **Endpoint**: `/transactions/:id`
* **Success Response (200 OK)**:
  ```json
  {
    "message": "Transaction deleted successfully"
  }
  ```

---

## 3. Validation & Error Responses

The API uses standard HTTP status codes and custom validation JSONs to report issues.

### 1. Missing Parameter Error (e.g., leaving description empty on create)
* **Status Code**: `400 Bad Request`
* **Response Body**:
  ```json
  {
    "error": 201,
    "message": "Missing required parameters",
    "data": "/description"
  }
  ```

### 2. Invalid Field Values (e.g., negative amount, invalid type)
* **Status Code**: `400 Bad Request`
* **Response Body**:
  ```json
  {
    "error": 200,
    "message": "Validation error",
    "data": "/amount"
  }
  ```

### 3. Unauthorized Access (e.g., trying to modify another user's transaction)
* **Status Code**: `401 Unauthorized`
* **Response Body**:
  ```json
  {
    "error": 401,
    "message": "Unauthorized",
    "data": {}
  }
  ```
