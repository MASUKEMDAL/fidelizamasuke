/*
  # Sistema de Clientes Masuke Drinks

  1. New Tables
    - `customers`
      - `id` (uuid, primary key)
      - `name` (text, nome completo)
      - `phone` (text, telefone único)
      - `email` (text, email único)
      - `password_hash` (text, senha criptografada)
      - `points` (integer, pontos acumulados)
      - `total_spent` (decimal, total gasto)
      - `created_at` (timestamp)
      - `last_purchase` (timestamp)
    
    - `purchases`
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key)
      - `amount` (decimal, valor da compra)
      - `points_earned` (integer, pontos ganhos)
      - `created_at` (timestamp)
    
    - `rewards`
      - `id` (uuid, primary key)
      - `name` (text, nome da premiação)
      - `description` (text, descrição)
      - `points_required` (integer, pontos necessários)
      - `icon` (text, emoji do ícone)
      - `active` (boolean, se está ativa)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Customers can only access their own data
    - Admin functions for purchases and rewards management

  3. Initial Data
    - Pre-populate rewards table with default rewards
*/

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  points integer DEFAULT 0,
  total_spent decimal(10,2) DEFAULT 0.00,
  created_at timestamptz DEFAULT now(),
  last_purchase timestamptz
);

-- Purchases table
CREATE TABLE IF NOT EXISTS purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES customers(id) ON DELETE CASCADE,
  amount decimal(10,2) NOT NULL,
  points_earned integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Rewards table
CREATE TABLE IF NOT EXISTS rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  points_required integer NOT NULL,
  icon text DEFAULT '🎁',
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;

-- RLS Policies for customers
CREATE POLICY "Customers can read own data"
  ON customers
  FOR SELECT
  TO authenticated
  USING (auth.uid()::text = id::text);

CREATE POLICY "Customers can update own data"
  ON customers
  FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = id::text);

-- RLS Policies for purchases
CREATE POLICY "Customers can read own purchases"
  ON purchases
  FOR SELECT
  TO authenticated
  USING (customer_id::text = auth.uid()::text);

-- RLS Policies for rewards (public read)
CREATE POLICY "Anyone can read active rewards"
  ON rewards
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

-- Insert default rewards
INSERT INTO rewards (name, description, points_required, icon) VALUES
  ('Refrigerante Grátis', 'Ganhe um refrigerante de sua escolha', 500, '🥤'),
  ('Cerveja Premium', 'Cerveja premium da casa', 1000, '🍺'),
  ('Kit Especial', 'Kit com produtos selecionados', 2000, '🎁'),
  ('Desconto 15%', '15% de desconto na próxima compra', 3000, '💰'),
  ('Desconto 25%', '25% de desconto na próxima compra', 5000, '🏆'),
  ('Brinde Exclusivo', 'Brinde exclusivo Masuke Drinks', 8000, '⭐');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_purchases_customer_id ON purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_purchases_created_at ON purchases(created_at);