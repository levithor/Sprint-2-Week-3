BEGIN;

INSERT INTO users (username, password, email)
VALUES
    ('John Smith', '123', 'john@example.com'),
    ('Jane Smith', '123', 'jane@example.com')
ON CONFLICT (email) DO NOTHING;

INSERT INTO categories (name)
VALUES
    ('Electronics'),
    ('Furniture'),
    ('Accessories')
ON CONFLICT (name) DO NOTHING;

CREATE TEMP TABLE seed_run_sales (
    customer_email text NOT NULL,
    cashier_username text NOT NULL,
    sale_id integer NOT NULL,
    PRIMARY KEY (customer_email, cashier_username),
    UNIQUE (sale_id)
) ON COMMIT DROP;

WITH seed_sales(customer_email, cashier_username, total) AS (
    VALUES
        ('john@example.com', 'cashier01', 3000),
        ('jane@example.com', 'cashier02', 4800)
),
inserted_sales AS (
    INSERT INTO sales
        (user_id, cashier_id, total, cash_received, change_given)
    SELECT users.id, staff.id, seed.total, seed.total, 0
    FROM seed_sales AS seed
    JOIN users ON users.email = seed.customer_email
    JOIN staff
        ON staff.username = seed.cashier_username
        AND staff.role = 'cashier'
        AND staff.is_active = TRUE
    RETURNING id, user_id, cashier_id
)
INSERT INTO seed_run_sales (customer_email, cashier_username, sale_id)
SELECT users.email, staff.username, inserted_sales.id
FROM inserted_sales
JOIN users ON users.id = inserted_sales.user_id
JOIN staff ON staff.id = inserted_sales.cashier_id;

INSERT INTO products
    (name, price, stock, category_id, sale_id, is_for_sale, code)
SELECT seed.name, seed.price, seed.stock, categories.id,
    seed_run_sales.sale_id, TRUE, seed.code
FROM (VALUES
    ('Laptop', 25000, 10, 'Electronics', 'john@example.com', 'cashier01', 'LAPTOP-001'),
    ('Keyboard', 1500, 25, 'Electronics', 'john@example.com', 'cashier01', 'KEYBOARD-001'),
    ('Monitor', 6500, 8, 'Electronics', 'john@example.com', 'cashier01', 'MONITOR-001'),
    ('Office Chair', 4500, 5, 'Furniture', 'jane@example.com', 'cashier02', 'CHAIR-001'),
    ('Desk', 8000, 3, 'Furniture', 'jane@example.com', 'cashier02', 'DESK-001'),
    ('Mouse Pad', 300, 40, 'Accessories', 'jane@example.com', 'cashier02', 'MOUSE-PAD-001')
) AS seed(name, price, stock, category_name, customer_email, cashier_username, code)
JOIN categories ON categories.name = seed.category_name
JOIN seed_run_sales
    ON seed_run_sales.customer_email = seed.customer_email
    AND seed_run_sales.cashier_username = seed.cashier_username
ON CONFLICT (code) DO NOTHING;

INSERT INTO sale_items
    (sale_id, product_id, quantity, unit_price)
SELECT seed_run_sales.sale_id, products.id, seed.quantity, seed.unit_price
FROM (VALUES
    ('john@example.com', 'cashier01', 'KEYBOARD-001', 2, 1500),
    ('jane@example.com', 'cashier02', 'CHAIR-001', 1, 4500),
    ('jane@example.com', 'cashier02', 'MOUSE-PAD-001', 1, 300)
) AS seed(customer_email, cashier_username, product_code, quantity, unit_price)
JOIN seed_run_sales
    ON seed_run_sales.customer_email = seed.customer_email
    AND seed_run_sales.cashier_username = seed.cashier_username
JOIN products ON products.code = seed.product_code;

COMMIT;