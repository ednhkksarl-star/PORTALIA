-- Migration: Fix RLS - Clean Version
-- Description: Simplify RLS policies to avoid 500 errors

-- Step 1: Drop all existing policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can view service profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can update service profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can delete profiles" ON profiles;

DROP POLICY IF EXISTS "Users can view visitors for their service" ON visitors;
DROP POLICY IF EXISTS "Users can update visitors for their service" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can view visitors" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can insert visitors" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can update visitors" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can delete visitors" ON visitors;

DROP POLICY IF EXISTS "Users can view mail for their service" ON mail_entries;
DROP POLICY IF EXISTS "Users can update mail for their service" ON mail_entries;
DROP POLICY IF EXISTS "Authenticated users can view mail" ON mail_entries;
DROP POLICY IF EXISTS "Authenticated users can insert mail" ON mail_entries;
DROP POLICY IF EXISTS "Authenticated users can update mail" ON mail_entries;
DROP POLICY IF EXISTS "Authenticated users can delete mail" ON mail_entries;

-- Step 2: Create simple policies for profiles
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT 
  USING (auth.uid() = id);

CREATE POLICY "Authenticated users can view all profiles" ON profiles
  FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Authenticated users can insert profiles" ON profiles
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Authenticated users can update all profiles" ON profiles
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete profiles" ON profiles
  FOR DELETE 
  USING (auth.role() = 'authenticated');

-- Step 3: Create simple policies for visitors
CREATE POLICY "Authenticated users can view visitors" ON visitors
  FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update visitors" ON visitors
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete visitors" ON visitors
  FOR DELETE 
  USING (auth.role() = 'authenticated');

-- Step 4: Create simple policies for mail_entries
CREATE POLICY "Authenticated users can view mail" ON mail_entries
  FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert mail" ON mail_entries
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update mail" ON mail_entries
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete mail" ON mail_entries
  FOR DELETE 
  USING (auth.role() = 'authenticated');

