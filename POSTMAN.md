# Postman quick start

1. POST `/api/v1/auth/login` with `{ "email": "admin@fundsroom.local", "password": "Password@123" }`.
2. Copy the returned JWT into `Authorization: Bearer <token>`.
3. Test customers, products, challans and dashboard endpoints.

For the strongest demo, create a draft challan, verify stock is unchanged, confirm it, verify the OUT movement and then attempt a quantity larger than available stock to demonstrate the `INSUFFICIENT_STOCK` response.
