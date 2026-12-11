BEGIN;

INSERT INTO users (username, password, email)
VALUES
    ('John Smith', '123', 'john@example.com'),
    ('Jane Smith', '123', 'jane@example.com');

INSERT INTO categories (name)
VALUES
    ('Electronics'),
    ('Furniture'),
    ('Accessories');

INSERT INTO sales (user_id, total)
SELECT users.id, seed.total
FROM (VALUES
    ('john@example.com', 3000),
    ('jane@example.com', 4800)
) AS seed(email, total)
JOIN users ON users.email = seed.email;

INSERT INTO products
    (name, price, stock, category_id, sale_id, is_for_sale)
SELECT seed.name, seed.price, seed.stock, categories.id, sales.id, TRUE
FROM (VALUES
    ('Laptop', 25000, 10, 'Electronics', 'john@example.com'),
    ('Keyboard', 1500, 25, 'Electronics', 'john@example.com'),
    ('Monitor', 6500, 8, 'Electronics', 'john@example.com'),
    ('Office Chair', 4500, 5, 'Furniture', 'jane@example.com'),
    ('Desk', 8000, 3, 'Furniture', 'jane@example.com'),
    ('Mouse Pad', 300, 40, 'Accessories', 'jane@example.com')
) AS seed(name, price, stock, category_name, seller_email)
JOIN categories ON categories.name = seed.category_name
JOIN users ON users.email = seed.seller_email
JOIN sales ON sales.user_id = users.id;

INSERT INTO sale_items
    (sale_id, product_id, quantity, unit_price)
SELECT sales.id, products.id, seed.quantity, seed.unit_price
FROM (VALUES
    ('john@example.com', 'Keyboard', 2, 1500),
    ('jane@example.com', 'Office Chair', 1, 4500),
    ('jane@example.com', 'Mouse Pad', 1, 300)
) AS seed(seller_email, product_name, quantity, unit_price)
JOIN users ON users.email = seed.seller_email
JOIN sales ON sales.user_id = users.id
JOIN products ON products.name = seed.product_name;

COMMIT;