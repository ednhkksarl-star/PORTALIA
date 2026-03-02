-- Migration: Add RLS policies for entities table
-- Description: Enable RLS and add policies so authenticated users can read entities

-- Enable RLS on entities table
ALTER TABLE entities ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Authenticated users can view entities" ON entities;
DROP POLICY IF EXISTS "Authenticated users can insert entities" ON entities;
DROP POLICY IF EXISTS "Authenticated users can update entities" ON entities;
DROP POLICY IF EXISTS "Authenticated users can delete entities" ON entities;

-- Allow all authenticated users to view entities (needed for dropdowns)
CREATE POLICY "Authenticated users can view entities" ON entities
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Allow authenticated users to insert entities (for admins creating services)
CREATE POLICY "Authenticated users can insert entities" ON entities
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update entities (for admins updating services)
CREATE POLICY "Authenticated users can update entities" ON entities
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to delete entities (for admins deleting services)
CREATE POLICY "Authenticated users can delete entities" ON entities
  FOR DELETE 
  USING (auth.role() = 'authenticated');

