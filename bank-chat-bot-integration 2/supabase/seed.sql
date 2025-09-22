select vault.create_secret(
  'http://api.supabase.internal:8000',
  'supabase_url'
);


-- Insert test users with foodie or hawker roles
INSERT INTO
    auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        recovery_sent_at,
        last_sign_in_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
    ) (
        select
            '00000000-0000-0000-0000-000000000000', -- instance_id
            uuid_generate_v4(),                     -- id
            'authenticated',                        -- aud
            'authenticated',                        -- role
            'user' || (ROW_NUMBER() OVER ()) || '@example.com', -- email
            crypt('password123', gen_salt('bf')),   -- encrypted_password
            current_timestamp,                      -- email_confirmed_at
            current_timestamp,                      -- recovery_sent_at
            current_timestamp,                      -- last_sign_in_at
            '{"provider":"email","providers":["email"]}'::jsonb, -- raw_app_meta_data (jsonb)
            jsonb_build_object('name', 'User_' || (ROW_NUMBER() OVER ())),
            current_timestamp,                      -- created_at
            current_timestamp,                      -- updated_at
            '',                                     -- confirmation_token
            '',                                     -- email_change
            '',                                     -- email_change_token_new
            ''                                      -- recovery_token
        FROM
            generate_series(1, 5)
    );

-- Insert identities for test users
INSERT INTO
    auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
    ) (
        select
            uuid_generate_v4(),                     -- id
            id,                                     -- user_id
            id,                                     -- provider_id
            format('{"sub":"%s","email":"%s"}', id::text, email)::jsonb, -- identity_data (jsonb)
            'email',                                -- provider
            current_timestamp,                      -- last_sign_in_at
            current_timestamp,                      -- created_at
            current_timestamp                       -- updated_at
        from
            auth.users
    );


-- Seed data for diverse user profiles
INSERT INTO users (
    name, age, annual_income, credit_score, residential_status, risk_tolerance, educational_background,
    financial_goals, investment_horizon, liquidity_preference, monthly_expenses, debt_obligations,
    marital_status, dependent_needs, health_status, insurance_needs, savings_account_preference,
    investment_knowledge, religious_ethical_preference, income_growth_potential, user_id
)
VALUES
(
    'Tom', 36, 60000, 500, 'Living with parents', 'Medium', 'University graduate',
    'Saving for retirement and a future home', 'Long-term', TRUE, 2000.00, 5000.00,
    'Single', FALSE, 'Good', 'Health, Travel', 'High-interest', FALSE, FALSE, TRUE,
    (SELECT id FROM auth.users WHERE email = 'user1@example.com')
),
(
    'Alice', 29, 80000, 750, 'Renter', 'High', 'Masters in Finance',
    'Building wealth through high-risk investments', 'Medium-term', FALSE, 3000.00, 10000.00,
    'Married', FALSE, 'Good', 'Health, Pet', 'Flexible', TRUE, FALSE, TRUE,
    (SELECT id FROM auth.users WHERE email = 'user2@example.com')
),
(
    'John', 42, 40000, 650, 'Homeowner', 'Low', 'High School',
    'Saving for children’s education and emergency fund', 'Short-term', TRUE, 2500.00, 15000.00,
    'Married', TRUE, 'Chronic conditions', 'Health, Life, Child', 'Flexible', FALSE, FALSE, FALSE,
    (SELECT id FROM auth.users WHERE email = 'user3@example.com')
),
(
    'Sarah', 25, 35000, 580, 'Renter', 'Medium', 'Bachelor in Arts',
    'Saving for future travel and personal development', 'Short-term', TRUE, 1800.00, 2000.00,
    'Single', FALSE, 'Good', 'Travel', 'High-interest', FALSE, TRUE, TRUE,
    (SELECT id FROM auth.users WHERE email = 'user4@example.com')
),
(
    'Michael', 55, 120000, 820, 'Homeowner', 'Low', 'PhD in Engineering',
    'Planning for retirement and estate planning', 'Long-term', FALSE, 4000.00, 5000.00,
    'Married', TRUE, 'Good', 'Life, Health, Travel', 'Flexible', TRUE, FALSE, FALSE,
    (SELECT id FROM auth.users WHERE email = 'user5@example.com')
);


-- Seed data for products
INSERT INTO products (type, name, information)
VALUES
-- Investments
('investment', 'Unit Trust Funds', 'A diversified investment vehicle pooling funds from multiple investors to invest in various assets.'),
('investment', 'Structured Deposits', 'Combines traditional deposits with investment products to yield higher returns; principal is not guaranteed.'),
('investment', 'Dual Currency Investment Calculations', 'A currency-linked investment with potential higher returns but exposes to forex risks.'),
('investment', 'FX Margin Trading', 'Trading foreign currency pairs on margin; higher risk with potential high returns.'),
('investment', 'Supplementary Retirement Scheme', 'A voluntary retirement savings plan with tax benefits, dedicated to long-term growth.'),
('investment', 'Gold Investment Account', 'Allows customers to buy, hold, and sell gold without physical possession; ideal for diversification.'),

-- Insurance
('insurance', 'Travel Insurance', 'Provides coverage for medical expenses, trip cancellations, and lost belongings during travel.'),
('insurance', 'Pet Insurance', 'Covers veterinary expenses and related costs for pets.'),
('insurance', 'Car Insurance', 'Mandatory insurance covering damage or liability related to car ownership and driving.'),
('insurance', 'Child Insurance', 'A plan ensuring financial security and support for children’s future needs.'),
('insurance', 'Accidents & Infectious Diseases Insurance', 'Offers protection against costs due to accidents or infectious diseases.'),
('insurance', 'Medical Insurance', 'Covers medical and hospitalization expenses.'),

-- Savings Accounts
('savings account', 'FastSaver', 'An account offering a higher interest rate with no minimum balance requirement.'),
('savings account', 'FastSaver (Islamic)', 'Shariah-compliant high-interest savings account with no minimum balance requirement.'),
('savings account', 'StarSaver', 'A savings account offering additional interest benefits for consistent savings.'),
('savings account', 'StarSaver (Islamic)', 'Shariah-compliant version of StarSaver, focusing on consistent savings with extra benefits.'),
('savings account', 'Hajj Savings (Islamic)', 'Special savings plan for customers saving for Hajj pilgrimage expenses.'),
('savings account', 'Junior Saver', 'Designed for children to help them save and learn about financial management.'),
('savings account', 'Foreign Currency Savings', 'Savings account in foreign currency, allowing currency diversification and international access.'),

-- Fixed Deposits Account
('fixed deposit account', 'SGD Fixed Deposit', 'A time deposit account with a fixed term in SGD, offering guaranteed returns.'),
('fixed deposit account', 'Why Wait Fixed Deposit (Islamic)', 'Shariah-compliant fixed deposit with predetermined returns and flexible terms.'),
('fixed deposit account', 'Foreign Currency Fixed Deposit', 'Fixed deposit in a foreign currency, offering potential higher returns with exchange rate exposure.');
