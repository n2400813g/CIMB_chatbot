CREATE TABLE users (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name VARCHAR(50) NOT NULL,
    age INT CHECK (age >= 18),
    annual_income DECIMAL(15, 2) CHECK (annual_income >= 0),
    credit_score INT CHECK (credit_score BETWEEN 300 AND 850),
    residential_status VARCHAR(50),
    risk_tolerance VARCHAR(20),
    educational_background VARCHAR(50),
    financial_goals TEXT,
    investment_horizon VARCHAR(20),
    liquidity_preference BOOLEAN,
    monthly_expenses DECIMAL(10, 2),
    debt_obligations DECIMAL(10, 2),
    marital_status VARCHAR(20),
    dependent_needs BOOLEAN,
    health_status VARCHAR(50),
    insurance_needs TEXT,
    savings_account_preference VARCHAR(50),
    investment_knowledge BOOLEAN,
    religious_ethical_preference BOOLEAN,
    income_growth_potential BOOLEAN,
    user_id UUID NOT NULL REFERENCES auth.users (id) DEFAULT auth.uid()
);


CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    type VARCHAR(50) NOT NULL,        -- e.g., 'investment', 'insurance', 'savings account', 'fixed deposit account'
    name VARCHAR(100) NOT NULL,       -- Product name, e.g., 'unit trust funds', 'travel insurance'
    information TEXT            -- Any other relevant information, like features or benefits
);

