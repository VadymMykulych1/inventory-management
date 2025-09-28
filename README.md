## Project setup

```bash
$ npm install
```

## Database Setup with Docker

This project uses PostgreSQL running in Docker for local development.

### Prerequisites

- Docker and Docker Compose installed on your system

### Start Database

```bash
# Start PostgreSQL database
docker compose up -d db

# Check database status
docker compose ps

# View database logs
docker compose logs -f db
```

### Database Migration

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init

# Reset database (if needed)
npx prisma migrate reset
```

### Optional: Database Administration

```bash
# Start pgAdmin (web-based database management)
# NOTE: This is required to access http://localhost:8080
docker compose --profile tools up -d

# Access pgAdmin at http://localhost:8080
# Login: admin@inventory.com / admin123
# Server connection:
#   Host: inventory_postgres_db
#   Port: 5432
#   Database: inventory_management
#   Username: postgres
#   Password: postgres
```

### Stop Database

```bash
# Stop all containers
docker compose down

# Stop and remove all data (⚠️ This deletes all data!)
docker compose down -v
```

## Environment Configuration

The project uses the following database configuration:

- **Database**: PostgreSQL 16
- **Host**: localhost
- **Port**: 2345 (mapped from container's 5432)
- **Database Name**: inventory_management
- **Username**: postgres
- **Password**: postgres
- **Connection String**: `postgresql://postgres:postgres@localhost:2345/inventory_management`

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```
---

# Inventory Management API

This project implements a comprehensive inventory management system with the following features:

## Database Schema

- **InventoryItem** (id, name, sku, type, unit)
- **InventoryStock** (id, item_id, location, quantity)
- **Order** (id, order_number, status)
- **OrderItem** (id, order_id, item_id, quantity)

## API Endpoints

### Inventory Management
- `POST /inventory/items` - Create new inventory item
- `GET /inventory/items` - Get all inventory items with stock info
- `GET /inventory/items/:id` - Get specific inventory item
- `PATCH /inventory/items/:id` - Update inventory item
- `DELETE /inventory/items/:id` - Delete inventory item
- `POST /inventory/stock` - Add stock to inventory
- `GET /inventory/items/:id/stock` - Get stock levels for specific item

### Orders Management
- `POST /orders` - Create order with order items
- `GET /orders` - Get all orders (with optional status filter)
- `GET /orders/:id` - Get specific order with details
- `GET /orders/status/:status` - Get orders by status
- `PATCH /orders/:id` - Update order
- `DELETE /orders/:id` - Delete order
- `PUT /orders/:id/fulfill` - **Fulfill order (decrease stock and mark as fulfilled)**

## 🧪 API Testing with cURL

### **1. Create New Inventory Items**

```bash
# Create a laptop item
curl -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Laptop Computer",
    "sku": "LAP001",
    "type": "Electronics",
    "unit": "piece"
  }'

# Create a mouse item
curl -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Mouse",
    "sku": "MOU001",
    "type": "Electronics",
    "unit": "piece"
  }'

# Create a notebook item
curl -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Office Notebook",
    "sku": "NOT001",
    "type": "Stationery",
    "unit": "piece"
  }'
```

### **2. Get All Inventory Items**

```bash
# Get all items with stock information
curl -X GET http://localhost:3000/inventory/items
```

### **3. Get Specific Inventory Item**

```bash
# Replace {ITEM_ID} with actual ID from create response
curl -X GET http://localhost:3000/inventory/items/{ITEM_ID}
```

### **4. Add Stock to Inventory**

```bash
# Add stock for laptop in Warehouse A (replace {ITEM_ID})
curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d '{
    "itemId": "{ITEM_ID}",
    "location": "Warehouse A",
    "quantity": 50
  }'

# Add more stock for same laptop in different location
curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d '{
    "itemId": "{ITEM_ID}",
    "location": "Warehouse B",
    "quantity": 25
  }'

# Add additional stock to existing location (will be added to current quantity)
curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d '{
    "itemId": "{ITEM_ID}",
    "location": "Warehouse A",
    "quantity": 10
  }'
```

### **5. Get Stock Levels for Specific Item**

```bash
# Get total stock levels for a specific item (replace {ITEM_ID})
curl -X GET http://localhost:3000/inventory/items/{ITEM_ID}/stock
```

### **6. Update Inventory Item**

```bash
# Update item details (replace {ITEM_ID})
curl -X PATCH http://localhost:3000/inventory/items/{ITEM_ID} \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gaming Laptop Computer",
    "type": "Gaming Electronics"
  }'
```

### **7. Delete Inventory Item**

```bash
# Delete an inventory item (replace {ITEM_ID})
curl -X DELETE http://localhost:3000/inventory/items/{ITEM_ID}
```

## 🚀 Complete Testing Workflow

```bash
# 1. Start your NestJS server first
npm run start:dev

# 2. Create a test item and capture the ID
RESPONSE=$(curl -s -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Laptop",
    "sku": "TEST001",
    "type": "Electronics",
    "unit": "piece"
  }')

echo "Created item: $RESPONSE"

# 3. Extract item ID (you'll need to do this manually from the response)
# Look for something like: {"id":"clxxxxxx","name":"Test Laptop",...}
ITEM_ID="YOUR_ACTUAL_ITEM_ID_HERE"

# 4. Add stock to the item
curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d "{
    \"itemId\": \"$ITEM_ID\",
    \"location\": \"Main Warehouse\",
    \"quantity\": 100
  }"

# 5. Check stock levels
curl -X GET "http://localhost:3000/inventory/items/$ITEM_ID/stock"

# 6. View all items
curl -X GET http://localhost:3000/inventory/items
```

## � Orders API Testing

### **1. Create Orders with Multiple Items**

```bash
# Create an order with multiple items (replace {ITEM_ID_1} and {ITEM_ID_2} with actual IDs)
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderNumber": "ORD-001",
    "orderItems": [
      {
        "itemId": "{ITEM_ID_1}",
        "quantity": 2
      },
      {
        "itemId": "{ITEM_ID_2}",
        "quantity": 1
      }
    ]
  }'

# Create another order
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderNumber": "ORD-002",
    "orderItems": [
      {
        "itemId": "{ITEM_ID_1}",
        "quantity": 5
      }
    ]
  }'
```

### **2. Get All Orders**

```bash
# Get all orders
curl -X GET http://localhost:3000/orders

# Get orders by status
curl -X GET "http://localhost:3000/orders?status=PENDING"
curl -X GET "http://localhost:3000/orders?status=COMPLETED"
curl -X GET "http://localhost:3000/orders?status=CANCELLED"
```

### **3. Get Specific Order**

```bash
# Get specific order with details (replace {ORDER_ID})
curl -X GET http://localhost:3000/orders/{ORDER_ID}
```

### **4. Fulfill Orders (Key Feature)**

```bash
# Fulfill an order - this will:
# 1. Check stock availability
# 2. Decrease inventory stock
# 3. Mark order as COMPLETED
curl -X PUT http://localhost:3000/orders/{ORDER_ID}/fulfill

# Example with real order ID
curl -X PUT http://localhost:3000/orders/clxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx/fulfill
```

### **5. Get Orders by Status**

```bash
# Get pending orders
curl -X GET http://localhost:3000/orders/status/PENDING

# Get completed orders
curl -X GET http://localhost:3000/orders/status/COMPLETED

# Get cancelled orders
curl -X GET http://localhost:3000/orders/status/CANCELLED
```

### **6. Update Order**

```bash
# Update order status (replace {ORDER_ID})
curl -X PATCH http://localhost:3000/orders/{ORDER_ID} \
  -H "Content-Type: application/json" \
  -d '{
    "status": "CANCELLED"
  }'
```

### **7. Delete Order**

```bash
# Delete an order (replace {ORDER_ID})
curl -X DELETE http://localhost:3000/orders/{ORDER_ID}
```

## 🚀 Complete E2E Testing Workflow

### **Full Inventory + Orders Integration Test**

```bash
# 1. Start servers
npm run start:dev
# In another terminal: npx prisma dev

# 2. Create inventory items
LAPTOP_RESPONSE=$(curl -s -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gaming Laptop",
    "sku": "LAPTOP-001",
    "type": "Electronics",
    "unit": "piece"
  }')

MOUSE_RESPONSE=$(curl -s -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Mouse",
    "sku": "MOUSE-001", 
    "type": "Electronics",
    "unit": "piece"
  }')

echo "Created items: $LAPTOP_RESPONSE"
echo "Created items: $MOUSE_RESPONSE"

# 3. Extract item IDs (manually copy from above responses)
LAPTOP_ID="YOUR_LAPTOP_ID_HERE"
MOUSE_ID="YOUR_MOUSE_ID_HERE"

# 4. Add stock to items
curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d "{
    \"itemId\": \"$LAPTOP_ID\",
    \"location\": \"Warehouse A\",
    \"quantity\": 10
  }"

curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d "{
    \"itemId\": \"$MOUSE_ID\",
    \"location\": \"Warehouse A\", 
    \"quantity\": 20
  }"

# 5. Create order
ORDER_RESPONSE=$(curl -s -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d "{
    \"orderNumber\": \"ORD-$(date +%s)\",
    \"orderItems\": [
      {
        \"itemId\": \"$LAPTOP_ID\",
        \"quantity\": 2
      },
      {
        \"itemId\": \"$MOUSE_ID\",
        \"quantity\": 3
      }
    ]
  }")

echo "Created order: $ORDER_RESPONSE"

# 6. Extract order ID (manually copy from above response)
ORDER_ID="YOUR_ORDER_ID_HERE"

# 7. Check stock before fulfillment
curl -X GET "http://localhost:3000/inventory/items/$LAPTOP_ID/stock"
curl -X GET "http://localhost:3000/inventory/items/$MOUSE_ID/stock"

# 8. Fulfill the order (this decreases stock automatically)
curl -X PUT "http://localhost:3000/orders/$ORDER_ID/fulfill"

# 9. Verify stock was decreased
curl -X GET "http://localhost:3000/inventory/items/$LAPTOP_ID/stock"
curl -X GET "http://localhost:3000/inventory/items/$MOUSE_ID/stock"

# 10. Check order status (should be COMPLETED)
curl -X GET "http://localhost:3000/orders/$ORDER_ID"
```

## 🔧 Error Testing - Orders

Test error scenarios for orders:

```bash
# Test duplicate order number (should fail)
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderNumber": "ORD-001",
    "orderItems": [
      {
        "itemId": "some-item-id",
        "quantity": 1
      }
    ]
  }'

# Test invalid item ID in order (should fail)
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderNumber": "ORD-INVALID",
    "orderItems": [
      {
        "itemId": "invalid-item-id",
        "quantity": 1
      }
    ]
  }'

# Test fulfilling order with insufficient stock (should fail)
# First create an order that requires more stock than available
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderNumber": "ORD-INSUFFICIENT",
    "orderItems": [
      {
        "itemId": "{ITEM_ID}",
        "quantity": 999
      }
    ]
  }'

# Then try to fulfill it (should fail with insufficient stock error)
curl -X PUT http://localhost:3000/orders/{ORDER_ID}/fulfill

# Test fulfilling already completed order (should fail)
# Try to fulfill the same order twice
curl -X PUT http://localhost:3000/orders/{COMPLETED_ORDER_ID}/fulfill

# Test validation errors (missing required fields)
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderItems": []
  }'
```

---

## 🚀 Quick Start Guide

1. **Start the database**:
   ```bash
   docker compose up -d db
   ```

2. **Run migrations**:
   ```bash
   npx prisma migrate dev --name init
   ```

3. **Start the application**:
   ```bash
   npm run start:dev
   ```

4. **Test the API**:
   ```bash
   curl -X GET http://localhost:3000/inventory/items
   ```

5. **Access database admin** (optional):
   ```bash
   # Start pgAdmin (required for http://localhost:8080)
   docker compose --profile tools up -d
   # Then visit http://localhost:8080
   # Login: admin@inventory.com / admin123
   ```

## 🔧 Development Commands

| Command | Description |
|---------|-------------|
| `docker compose up -d db` | Start PostgreSQL database only |
| `docker compose --profile tools up -d` | Start PostgreSQL + pgAdmin (port 8080) |
| `docker compose ps` | Check container status |
| `docker compose logs -f db` | View database logs |
| `docker compose logs -f pgadmin` | View pgAdmin logs |
| `docker compose down` | Stop all containers |
| `npx prisma studio` | Open Prisma Studio (database GUI) |
| `npx prisma migrate dev` | Create and apply new migration |
| `npx prisma db seed` | Run database seeding |
| `npm run start:dev` | Start NestJS in development mode |
| `npm run test` | Run unit tests |
| `npm run lint` | Run ESLint |

## 📁 Project Structure

```
src/
├── inventory/           # Inventory management module
│   ├── dto/            # Data Transfer Objects
│   ├── inventory.controller.ts
│   ├── inventory.service.ts
│   └── inventory.module.ts
├── orders/             # Orders management module
│   ├── dto/            # Data Transfer Objects
│   ├── orders.controller.ts
│   ├── orders.service.ts
│   └── orders.module.ts
├── prisma.service.ts   # Prisma database service
└── main.ts            # Application entry point

prisma/
└── schema.prisma      # Database schema definition

docker-compose.yml     # Docker services configuration
```

---
```

## 📊 Advanced Usage Examples

### **Business Scenarios**

```bash
# Scenario 1: Low Stock Alert
# Get all items and check their stock levels
curl -X GET http://localhost:3000/inventory/items | jq '.[] | select(.stocks | map(.quantity) | add < 5)'

# Scenario 2: Order Analytics
# Get all completed orders for reporting
curl -X GET http://localhost:3000/orders/status/COMPLETED

# Scenario 3: Pending Order Processing
# Get all pending orders that need fulfillment
curl -X GET http://localhost:3000/orders/status/PENDING

# Scenario 4: Multi-location Stock Management
# Add stock to different locations
curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d '{
    "itemId": "{ITEM_ID}",
    "location": "Warehouse B",
    "quantity": 50
  }'

# Check total stock across all locations
curl -X GET "http://localhost:3000/inventory/items/{ITEM_ID}/stock"
```

## �🔧 Error Testing

Test error scenarios:

```bash
# Test duplicate SKU (should fail)
curl -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Another Laptop",
    "sku": "LAP001",
    "type": "Electronics", 
    "unit": "piece"
  }'

# Test invalid item ID for stock
curl -X POST http://localhost:3000/inventory/stock \
  -H "Content-Type: application/json" \
  -d '{
    "itemId": "invalid-id",
    "location": "Test Location",
    "quantity": 10
  }'

# Test validation errors (missing required fields)
curl -X POST http://localhost:3000/inventory/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Incomplete Item"
  }'
```

## Database Setup

```bash
# Start Prisma development server
npx prisma dev

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init-inventory-system

# View database in Prisma Studio
npx prisma studio
```

