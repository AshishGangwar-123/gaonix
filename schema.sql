-- Drop existing objects if any
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS profiles;

-- 1. PROFILES Table (Custom properties on top of Supabase Auth)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  role TEXT CHECK (role IN ('customer', 'shop', 'delivery', 'admin')) DEFAULT 'customer',
  village TEXT,
  is_approved BOOLEAN DEFAULT true,
  owner_name TEXT,
  shop_name TEXT,
  email TEXT,
  address_detail TEXT,
  upi_id TEXT,
  banner_style TEXT,
  category TEXT,
  total_paid NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS (Row Level Security)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read-access to profiles" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Allow users to update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Allow users to insert their own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. CATEGORIES Table (Managed by Admin)
CREATE TABLE categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name_en TEXT NOT NULL UNIQUE,
  name_hi TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  partner_overprice_percent NUMERIC DEFAULT 0,
  vendor_overprice_percent NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read-access to categories" ON categories
  FOR SELECT USING (true);

CREATE POLICY "Allow admins to manage categories" ON categories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Insert default categories
INSERT INTO categories (name_en, name_hi, icon) VALUES
('Pizza', 'पिज्जा', '🍕'),
('Burger', 'बर्गर', '🍔'),
('Pasta', 'पास्ता', '🍝');

-- 3. PRODUCTS Table
CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  price NUMERIC NOT NULL CHECK (price >= 0),
  image TEXT,
  description_en TEXT,
  description_hi TEXT,
  rating NUMERIC DEFAULT 5.0,
  tags TEXT[],
  shop_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read-access to products" ON products
  FOR SELECT USING (true);

CREATE POLICY "Allow shops to manage their own products" ON products
  FOR ALL USING (
    auth.uid() = shop_id AND 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'shop'
    )
  );

-- 4. ORDERS Table
CREATE TABLE orders (
  id TEXT PRIMARY KEY, -- ORD-XXXX format
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  items JSONB NOT NULL, -- list of items ordered
  total NUMERIC NOT NULL,
  delivery_charge NUMERIC DEFAULT 0,
  distance_km NUMERIC DEFAULT 0,
  status TEXT CHECK (status IN ('placed', 'preparing', 'ready', 'accepted', 'picked_up', 'delivered', 'cancelled')) DEFAULT 'placed',
  otp TEXT NOT NULL, -- 4-digit code
  shop_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  shop_name TEXT NOT NULL,
  shop_address TEXT NOT NULL,
  delivery_boy_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  delivery_boy_name TEXT,
  payment_method TEXT DEFAULT 'cod' CHECK (payment_method IN ('cod', 'online')),
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed')),
  latitude NUMERIC,
  longitude NUMERIC,
  address_type TEXT CHECK (address_type IN ('gps', 'manual')),
  cod_surcharge NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  accepted_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Customer can read/insert their own orders
CREATE POLICY "Allow customers to view their own orders" ON orders
  FOR SELECT USING (auth.uid() = customer_id);

CREATE POLICY "Allow customers to insert orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = customer_id);

-- Shop can view and update orders destined for their shop
CREATE POLICY "Allow shops to view their orders" ON orders
  FOR SELECT USING (
    auth.uid() = shop_id AND 
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'shop')
  );

CREATE POLICY "Allow shops to update order status" ON orders
  FOR UPDATE USING (
    auth.uid() = shop_id AND 
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'shop')
  );

-- Delivery boys can view ready/active orders, and update them
CREATE POLICY "Allow delivery to view active/ready orders" ON orders
  FOR SELECT USING (
    status = 'ready' OR 
    delivery_boy_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

CREATE POLICY "Allow delivery to update order" ON orders
  FOR UPDATE USING (
    delivery_boy_id IS NULL OR 
    delivery_boy_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- Admin has full access
CREATE POLICY "Allow admins full access to orders" ON orders
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 5. Trigger profile creation on Auth Sign Up automatically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id, name, phone, role, village, is_approved,
    owner_name, shop_name, email, address_detail, upi_id, banner_style, category
  )
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'name', 'User'),
    COALESCE(new.raw_user_meta_data->>'phone', new.email), -- fallback
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    new.raw_user_meta_data->>'village',
    TRUE,
    new.raw_user_meta_data->>'owner_name',
    new.raw_user_meta_data->>'shop_name',
    new.email,
    new.raw_user_meta_data->>'address_detail',
    new.raw_user_meta_data->>'upi_id',
    new.raw_user_meta_data->>'banner_style',
    new.raw_user_meta_data->>'category'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. PROMOTIONS Table (Banners & Top Strips — managed by Admin)
DROP TABLE IF EXISTS promotions;
CREATE TABLE promotions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT CHECK (type IN ('top_strip', 'banner')) DEFAULT 'banner',
  title TEXT NOT NULL,
  subtitle TEXT,
  target_url TEXT,
  discount_percent INTEGER DEFAULT 0,
  bg_color TEXT DEFAULT '#1B7A2B',
  text_color TEXT DEFAULT '#FFFFFF',
  is_active BOOLEAN DEFAULT true,
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active promotions" ON promotions
  FOR SELECT USING (
    is_active = true AND
    (start_time IS NULL OR start_time <= now()) AND
    (end_time IS NULL OR end_time >= now())
  );

CREATE POLICY "Admins manage promotions" ON promotions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- Insert sample promotions
INSERT INTO promotions (type, title, subtitle, target_url, discount_percent, bg_color, text_color, is_active) VALUES
('top_strip', '🎉 आज सभी ऑर्डर पर 20% छूट! केवल आज के लिए', 'Use code: GEONIX20', '/offers', 20, '#1B7A2B', '#FFFFFF', true),
('banner', 'Pizza Party! 🍕 Buy 2 Get 1 Free', 'Valid on all pizzas today', '/category/pizza', 33, '#FF6B35', '#FFFFFF', true);


-- 7. APP_SETTINGS Table (Platform-wide config — managed by Admin)
DROP TABLE IF EXISTS app_settings;
CREATE TABLE app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  label TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read app settings" ON app_settings
  FOR SELECT USING (true);

CREATE POLICY "Admins manage app settings" ON app_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- Insert default settings
INSERT INTO app_settings (key, value, label) VALUES
  ('app_name', 'Geonix', 'App Name'),
  ('support_phone', '+91-9999999999', 'Support Phone'),
  ('support_email', 'support@geonix.in', 'Support Email'),
  ('delivery_charge_per_km', '5', 'Delivery Charge (₹/km)'),
  ('min_order_amount', '50', 'Minimum Order Amount (₹)'),
  ('max_delivery_radius_km', '15', 'Max Delivery Radius (km)'),
  ('platform_commission_percent', '10', 'Platform Commission (%)'),
  ('is_app_live', 'true', 'App Live Status');

-- 8. FLASH_STRIPS Table (Hourly promotional bars — managed by Admin)
DROP TABLE IF EXISTS flash_strips;
CREATE TABLE flash_strips (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  text_en TEXT NOT NULL,
  text_hi TEXT NOT NULL,
  color_start TEXT DEFAULT '#1B7A2B',
  color_middle TEXT,
  color_end TEXT DEFAULT '#115E20',
  text_color TEXT DEFAULT '#FFFFFF',
  animation TEXT CHECK (animation IN ('none', 'pulse', 'shake')) DEFAULT 'none',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE flash_strips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active flash strips" ON flash_strips
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins manage flash strips" ON flash_strips
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- Insert sample flash strip
INSERT INTO flash_strips (text_en, text_hi, color_start, color_middle, color_end, text_color, animation, is_active) VALUES
('🎁 Free delivery on orders ₹149+', '🎁 ₹149 से फ्री डिलीवरी', '#1B7A2B', '#115E20', '#093B13', '#FFFFFF', 'pulse', true);


-- ═══════════════════════════════════════════════════════════
-- 9. LOCAL_VENDORS Table (Non-partner cafes, restaurants, street vendors, hotels)
-- ═══════════════════════════════════════════════════════════
DROP TABLE IF EXISTS local_vendor_products;
DROP TABLE IF EXISTS local_vendors;

CREATE TABLE local_vendors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  category TEXT CHECK (category IN ('cafe', 'restaurant', 'street_food', 'hotel')) NOT NULL DEFAULT 'cafe',
  address TEXT NOT NULL,
  phone TEXT,
  image_url TEXT,
  rating NUMERIC DEFAULT 4.0,
  is_active BOOLEAN DEFAULT true,
  platform_charge_percent NUMERIC DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE local_vendors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active local vendors" ON local_vendors
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins manage local vendors" ON local_vendors
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );


-- ═══════════════════════════════════════════════════════════
-- 10. LOCAL_VENDOR_PRODUCTS Table
-- ═══════════════════════════════════════════════════════════
CREATE TABLE local_vendor_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_id UUID REFERENCES local_vendors(id) ON DELETE CASCADE NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  price NUMERIC NOT NULL CHECK (price >= 0),
  image TEXT,
  description_en TEXT,
  description_hi TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE local_vendor_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read available vendor products" ON local_vendor_products
  FOR SELECT USING (is_available = true);

CREATE POLICY "Admins manage vendor products" ON local_vendor_products
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );


-- ═══════════════════════════════════════════════════════════
-- 11. EXTEND ORDERS table with local vendor support
-- (Run these ALTER statements separately if table already exists)
-- ═══════════════════════════════════════════════════════════
ALTER TABLE orders ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'partner' CHECK (source_type IN ('partner', 'local_vendor'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS vendor_id UUID REFERENCES local_vendors(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS platform_charge NUMERIC DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'cod' CHECK (payment_method IN ('cod', 'online'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS latitude NUMERIC;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS longitude NUMERIC;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS address_type TEXT CHECK (address_type IN ('gps', 'manual'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cod_surcharge NUMERIC DEFAULT 0;



