DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'john@example.com')
        OR NOT EXISTS (SELECT 1 FROM users WHERE email = 'jane@example.com')
        OR NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Electronics')
        OR NOT EXISTS (SELECT 1 FROM products WHERE name = 'Keyboard')
        OR NOT EXISTS (
            SELECT 1
            FROM sales
            JOIN users ON users.id = sales.user_id
            WHERE users.email = 'john@example.com'
        )
        OR NOT EXISTS (
            SELECT 1
            FROM sales
            JOIN users ON users.id = sales.user_id
            WHERE users.email = 'jane@example.com'
        )
    THEN
        RAISE EXCEPTION 'Run sql/seed.sql before the constraint tests';
    END IF;

    -- Test 1: Missing required product name
    BEGIN
        INSERT INTO products
            (price, stock, category_id, sale_id, is_for_sale)
        VALUES
            (
                1000,
                5,
                (SELECT id FROM categories WHERE name = 'Electronics'),
                (
                    SELECT sales.id
                    FROM sales
                    JOIN users ON users.id = sales.user_id
                    WHERE users.email = 'john@example.com'
                ),
                TRUE
            );
        RAISE EXCEPTION 'Test 1 failed: expected a not-null violation';
    EXCEPTION
        WHEN not_null_violation THEN
            RAISE NOTICE 'Test 1 passed';
    END;

    -- Test 2: Duplicate email
    BEGIN
        INSERT INTO users (username, password, email)
        VALUES ('Duplicate User', 'test-password', 'john@example.com');
        RAISE EXCEPTION 'Test 2 failed: expected a unique violation';
    EXCEPTION
        WHEN unique_violation THEN
            RAISE NOTICE 'Test 2 passed';
    END;

    -- Test 3: Invalid category foreign key
    BEGIN
        INSERT INTO products
            (name, price, stock, category_id, sale_id, is_for_sale)
        VALUES
            (
                'Invalid Category Test',
                500,
                5,
                (SELECT COALESCE(MAX(id), 0) + 1 FROM categories),
                (
                    SELECT sales.id
                    FROM sales
                    JOIN users ON users.id = sales.user_id
                    WHERE users.email = 'john@example.com'
                ),
                TRUE
            );
        RAISE EXCEPTION 'Test 3 failed: expected a foreign-key violation';
    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'Test 3 passed';
    END;

    -- Test 4: Invalid product sale foreign key
    BEGIN
        INSERT INTO products
            (name, price, stock, category_id, sale_id, is_for_sale)
        VALUES
            (
                'Invalid Sale Test',
                500,
                5,
                (SELECT id FROM categories WHERE name = 'Electronics'),
                (SELECT COALESCE(MAX(id), 0) + 1 FROM sales),
                TRUE
            );
        RAISE EXCEPTION 'Test 4 failed: expected a foreign-key violation';
    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'Test 4 passed';
    END;

    -- Test 5: Invalid sale-item sale foreign key
    BEGIN
        INSERT INTO sale_items (sale_id, product_id, quantity, unit_price)
        VALUES
            (
                (SELECT COALESCE(MAX(id), 0) + 1 FROM sales),
                (SELECT id FROM products WHERE name = 'Keyboard'),
                1,
                1500
            );
        RAISE EXCEPTION 'Test 5 failed: expected a foreign-key violation';
    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'Test 5 passed';
    END;

    -- Test 6: Invalid sale-item product foreign key
    BEGIN
        INSERT INTO sale_items (sale_id, product_id, quantity, unit_price)
        VALUES
            (
                (
                    SELECT sales.id
                    FROM sales
                    JOIN users ON users.id = sales.user_id
                    WHERE users.email = 'john@example.com'
                ),
                (SELECT COALESCE(MAX(id), 0) + 1 FROM products),
                1,
                1500
            );
        RAISE EXCEPTION 'Test 6 failed: expected a foreign-key violation';
    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'Test 6 passed';
    END;

    -- Test 7: Missing required product price
    BEGIN
        INSERT INTO products
            (name, price, stock, category_id, sale_id, is_for_sale)
        VALUES
            (
                'Missing Price Test',
                NULL,
                5,
                (SELECT id FROM categories WHERE name = 'Electronics'),
                (
                    SELECT sales.id
                    FROM sales
                    JOIN users ON users.id = sales.user_id
                    WHERE users.email = 'john@example.com'
                ),
                TRUE
            );
        RAISE EXCEPTION 'Test 7 failed: expected a not-null violation';
    EXCEPTION
        WHEN not_null_violation THEN
            RAISE NOTICE 'Test 7 passed';
    END;

    -- Test 8: Delete a category referenced by products
    BEGIN
        DELETE FROM categories WHERE name = 'Electronics';
        RAISE EXCEPTION 'Test 8 failed: expected a foreign-key violation';
    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'Test 8 passed';
    END;
END
$$;
