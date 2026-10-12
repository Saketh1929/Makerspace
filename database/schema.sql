CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  role VARCHAR(50) NOT NULL,
  department VARCHAR(100) NOT NULL,
  avatar VARCHAR(255),
  status VARCHAR(50) DEFAULT 'active',
  phone VARCHAR(50),
  bio TEXT,
  skills VARCHAR(255),
  password_hash VARCHAR(255),
  last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  session_version INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  category VARCHAR(50),
  status VARCHAR(50) NOT NULL,
  location VARCHAR(255) NOT NULL,
  asset_id VARCHAR(100),
  qr_code VARCHAR(100),
  warranty VARCHAR(100),
  serial_number VARCHAR(100),
  purchase_date VARCHAR(100),
  quantity INT DEFAULT 0,
  unit VARCHAR(50),
  threshold INT,
  reorder_level INT,
  total_quantity INT DEFAULT 0,
  available_quantity INT DEFAULT 0,
  allocated_quantity INT DEFAULT 0,
  damaged_quantity INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL,
  progress INT NOT NULL DEFAULT 0,
  resources INT DEFAULT 0,
  team_members INT DEFAULT 0,
  alerts INT DEFAULT 0,
  lead_user_id VARCHAR(50) REFERENCES users(id),
  lead VARCHAR(100),
  start_date VARCHAR(50) NOT NULL,
  end_date VARCHAR(50) NOT NULL,
  created_by VARCHAR(50) REFERENCES users(id),
  approved_by VARCHAR(50) REFERENCES users(id),
  approved_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_members (
  id VARCHAR(50) PRIMARY KEY,
  project_id VARCHAR(50) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS project_stages (
  id VARCHAR(50) PRIMARY KEY,
  project_id VARCHAR(50) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  stage_name VARCHAR(255) NOT NULL,
  stage_order INT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Draft'
);

CREATE TABLE IF NOT EXISTS project_allocations (
  id VARCHAR(50) PRIMARY KEY,
  project_id VARCHAR(50) REFERENCES projects(id) ON DELETE CASCADE,
  resource_id VARCHAR(50) REFERENCES inventory_items(id),
  quantity INT NOT NULL,
  allocated_by_user_id VARCHAR(50) REFERENCES users(id),
  allocated_by VARCHAR(100),
  resource_name VARCHAR(255),
  allocated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS requests (
  id VARCHAR(50) PRIMARY KEY,
  request_number VARCHAR(50) UNIQUE NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(50) NOT NULL,
  priority VARCHAR(50) NOT NULL,
  requested_by_id VARCHAR(50) REFERENCES users(id),
  requested_by_name VARCHAR(100),
  requested_by_email VARCHAR(100),
  requested_by_dept VARCHAR(100),
  created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reviewed_date TIMESTAMP,
  completed_date TIMESTAMP,
  notes TEXT,
  estimated_cost NUMERIC,
  department VARCHAR(100),
  quantity INT,
  association_kind VARCHAR(50),
  association_name VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS request_items (
  id VARCHAR(50) PRIMARY KEY,
  request_id VARCHAR(50) REFERENCES requests(id) ON DELETE CASCADE,
  item_id VARCHAR(50) REFERENCES inventory_items(id),
  name VARCHAR(255),
  quantity INT NOT NULL,
  unit VARCHAR(50) NOT NULL,
  estimated_cost NUMERIC
);

CREATE TABLE IF NOT EXISTS request_comments (
  id VARCHAR(50) PRIMARY KEY,
  request_id VARCHAR(50) REFERENCES requests(id) ON DELETE CASCADE,
  author_user_id VARCHAR(50) REFERENCES users(id),
  author VARCHAR(100),
  author_role VARCHAR(50),
  message TEXT NOT NULL,
  created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status_change VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS resource_assignments (
  id VARCHAR(50) PRIMARY KEY,
  item_id VARCHAR(50) REFERENCES inventory_items(id),
  item_name VARCHAR(255),
  item_type VARCHAR(50),
  quantity INT NOT NULL,
  assigned_to_user_id VARCHAR(50) REFERENCES users(id),
  assigned_to_id VARCHAR(50) REFERENCES users(id),
  assigned_to_name VARCHAR(100),
  assigned_to_email VARCHAR(100),
  assigned_to_dept VARCHAR(100),
  assigned_by VARCHAR(50) REFERENCES users(id),
  assigned_by_name VARCHAR(100),
  assigned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  due_date TIMESTAMP,
  start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  end_date TIMESTAMP,
  status VARCHAR(50) NOT NULL,
  notes TEXT,
  association_kind VARCHAR(50),
  association_id VARCHAR(50),
  association_name VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS resource_returns (
  id VARCHAR(50) PRIMARY KEY,
  assignment_id VARCHAR(50) NOT NULL REFERENCES resource_assignments(id) ON DELETE CASCADE,
  requested_by VARCHAR(50) REFERENCES users(id),
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  return_reason TEXT,
  resource_condition VARCHAR(50),
  verified_by VARCHAR(50) REFERENCES users(id),
  verified_at TIMESTAMP,
  reviewed_by VARCHAR(50) REFERENCES users(id),
  approved_at TIMESTAMP,
  rejected_at TIMESTAMP,
  status VARCHAR(50) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
  id VARCHAR(50) PRIMARY KEY,
  event_number VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL,
  start_date VARCHAR(100) NOT NULL,
  end_date VARCHAR(100) NOT NULL,
  location VARCHAR(255) NOT NULL,
  organizer_id VARCHAR(50) REFERENCES users(id),
  organizer_name VARCHAR(100),
  organizer_email VARCHAR(100),
  organizer_dept VARCHAR(100),
  expected_attendees INT NOT NULL DEFAULT 0,
  max_attendees INT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_allocations (
  id VARCHAR(50) PRIMARY KEY,
  event_id VARCHAR(50) REFERENCES events(id) ON DELETE CASCADE,
  resource_id VARCHAR(50) REFERENCES inventory_items(id),
  resource_name VARCHAR(255),
  quantity INT NOT NULL,
  returned_quantity INT DEFAULT 0,
  returned_by VARCHAR(50) REFERENCES users(id),
  returned_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_registrations (
  id VARCHAR(50) PRIMARY KEY,
  event_id VARCHAR(50) REFERENCES events(id) ON DELETE CASCADE,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  user_name VARCHAR(100),
  email VARCHAR(100),
  department VARCHAR(100),
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(50) NOT NULL,
  UNIQUE (event_id, user_id)
);

CREATE TABLE IF NOT EXISTS damage_reports (
  id VARCHAR(50) PRIMARY KEY,
  report_number VARCHAR(50) UNIQUE NOT NULL,
  item_id VARCHAR(50) REFERENCES inventory_items(id),
  resource VARCHAR(255),
  category VARCHAR(100),
  severity VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  image_upload TEXT,
  comments TEXT,
  location VARCHAR(255),
  status VARCHAR(50) NOT NULL,
  reported_by_id VARCHAR(50) REFERENCES users(id),
  reported_by_name VARCHAR(100),
  reported_by_email VARCHAR(100),
  reported_by_dept VARCHAR(100),
  reported_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reviewed_date TIMESTAMP,
  resolved_date TIMESTAMP,
  additional_comments TEXT
);

CREATE TABLE IF NOT EXISTS damage_comments (
  id VARCHAR(50) PRIMARY KEY,
  damage_report_id VARCHAR(50) REFERENCES damage_reports(id) ON DELETE CASCADE,
  report_id VARCHAR(50) REFERENCES damage_reports(id) ON DELETE CASCADE,
  author_user_id VARCHAR(50) REFERENCES users(id),
  author VARCHAR(100),
  message TEXT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  system BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS maintenance_tasks (
  id VARCHAR(50) PRIMARY KEY,
  item_id VARCHAR(50) REFERENCES inventory_items(id),
  damage_report_id VARCHAR(50) REFERENCES damage_reports(id),
  item_name VARCHAR(255),
  type VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  priority VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  assigned_to_user_id VARCHAR(50) REFERENCES users(id),
  assigned_to VARCHAR(100),
  location VARCHAR(255) NOT NULL,
  scheduled_date TIMESTAMP NOT NULL,
  estimated_duration VARCHAR(50) NOT NULL,
  progress INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_date TIMESTAMP
);

CREATE TABLE IF NOT EXISTS maintenance_documents (
  id VARCHAR(50) PRIMARY KEY,
  maintenance_id VARCHAR(50) NOT NULL REFERENCES maintenance_tasks(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_path TEXT NOT NULL,
  uploaded_by VARCHAR(50) REFERENCES users(id),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vendors (
  id VARCHAR(50) PRIMARY KEY,
  vendor_name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255),
  email VARCHAR(100),
  phone VARCHAR(50),
  address TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS procurement_recommendations (
  id VARCHAR(50) PRIMARY KEY,
  item_id VARCHAR(50) REFERENCES inventory_items(id),
  current_quantity INT NOT NULL,
  recommended_quantity INT NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS procurement_orders (
  id VARCHAR(50) PRIMARY KEY,
  order_number VARCHAR(50) UNIQUE NOT NULL,
  item_name VARCHAR(255),
  item_id VARCHAR(50) REFERENCES inventory_items(id),
  vendor_id VARCHAR(50) REFERENCES vendors(id),
  quantity INT NOT NULL,
  unit VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  priority VARCHAR(50) NOT NULL,
  estimated_cost NUMERIC NOT NULL,
  vendor VARCHAR(100),
  requested_by_user_id VARCHAR(50) REFERENCES users(id),
  requested_by VARCHAR(100),
  created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ordered_date TIMESTAMP,
  shipped_date TIMESTAMP,
  delivered_date TIMESTAMP,
  verified_date TIMESTAMP,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id),
  category VARCHAR(50) NOT NULL,
  priority VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  entity_type VARCHAR(50),
  entity_id VARCHAR(50),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read BOOLEAN DEFAULT FALSE,
  action_url VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id VARCHAR(50) PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  user_id VARCHAR(50) REFERENCES users(id),
  user_name VARCHAR(100),
  entity_type VARCHAR(50),
  entity_id VARCHAR(50),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(50) PRIMARY KEY,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  performed_by VARCHAR(50),
  performed_by_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_performed_by ON audit_logs(performed_by);

ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS skills VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INT NOT NULL DEFAULT 1;

ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS category VARCHAR(50);
ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS allocated_quantity INT DEFAULT 0;

ALTER TABLE projects ADD COLUMN IF NOT EXISTS lead_user_id VARCHAR(50) REFERENCES users(id);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS created_by VARCHAR(50) REFERENCES users(id);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS approved_by VARCHAR(50) REFERENCES users(id);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;

ALTER TABLE project_allocations ADD COLUMN IF NOT EXISTS allocated_by_user_id VARCHAR(50) REFERENCES users(id);
ALTER TABLE project_allocations ALTER COLUMN resource_name DROP NOT NULL;

ALTER TABLE requests ALTER COLUMN requested_by_name DROP NOT NULL;
ALTER TABLE requests ALTER COLUMN requested_by_email DROP NOT NULL;
ALTER TABLE requests ALTER COLUMN requested_by_dept DROP NOT NULL;
ALTER TABLE requests ALTER COLUMN department DROP NOT NULL;

ALTER TABLE request_items ADD COLUMN IF NOT EXISTS item_id VARCHAR(50) REFERENCES inventory_items(id);
ALTER TABLE request_items ALTER COLUMN name DROP NOT NULL;

ALTER TABLE request_comments ADD COLUMN IF NOT EXISTS author_user_id VARCHAR(50) REFERENCES users(id);
ALTER TABLE request_comments ALTER COLUMN author DROP NOT NULL;

ALTER TABLE resource_assignments ADD COLUMN IF NOT EXISTS assigned_to_user_id VARCHAR(50) REFERENCES users(id);
ALTER TABLE resource_assignments ADD COLUMN IF NOT EXISTS assigned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE resource_assignments ADD COLUMN IF NOT EXISTS due_date TIMESTAMP;
ALTER TABLE resource_assignments ADD COLUMN IF NOT EXISTS returned_at TIMESTAMP;
ALTER TABLE resource_assignments ADD COLUMN IF NOT EXISTS assigned_by VARCHAR(50) REFERENCES users(id);
ALTER TABLE resource_assignments ADD COLUMN IF NOT EXISTS assigned_by_name VARCHAR(100);
ALTER TABLE resource_assignments ALTER COLUMN item_name DROP NOT NULL;
ALTER TABLE resource_assignments ALTER COLUMN item_type DROP NOT NULL;
ALTER TABLE resource_assignments ALTER COLUMN assigned_to_name DROP NOT NULL;
ALTER TABLE resource_assignments ALTER COLUMN assigned_to_email DROP NOT NULL;
ALTER TABLE resource_assignments ALTER COLUMN assigned_to_dept DROP NOT NULL;

ALTER TABLE resource_returns ADD COLUMN IF NOT EXISTS return_reason TEXT;
ALTER TABLE resource_returns ADD COLUMN IF NOT EXISTS resource_condition VARCHAR(50);
ALTER TABLE resource_returns ADD COLUMN IF NOT EXISTS reviewed_by VARCHAR(50) REFERENCES users(id);
ALTER TABLE resource_returns ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;
ALTER TABLE resource_returns ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP;

ALTER TABLE events ALTER COLUMN organizer_name DROP NOT NULL;
ALTER TABLE events ALTER COLUMN organizer_email DROP NOT NULL;
ALTER TABLE events ALTER COLUMN organizer_dept DROP NOT NULL;

ALTER TABLE event_allocations ADD COLUMN IF NOT EXISTS returned_quantity INT DEFAULT 0;
ALTER TABLE event_allocations ADD COLUMN IF NOT EXISTS returned_by VARCHAR(50) REFERENCES users(id);
ALTER TABLE event_allocations ADD COLUMN IF NOT EXISTS returned_at TIMESTAMP;
ALTER TABLE event_allocations ALTER COLUMN resource_name DROP NOT NULL;

ALTER TABLE event_registrations ALTER COLUMN user_id TYPE VARCHAR(50);
ALTER TABLE event_registrations ALTER COLUMN user_name DROP NOT NULL;
ALTER TABLE event_registrations ALTER COLUMN email DROP NOT NULL;
ALTER TABLE event_registrations ALTER COLUMN department DROP NOT NULL;

ALTER TABLE damage_reports ADD COLUMN IF NOT EXISTS item_id VARCHAR(50) REFERENCES inventory_items(id);
ALTER TABLE damage_reports ADD COLUMN IF NOT EXISTS resource VARCHAR(255);
ALTER TABLE damage_reports ADD COLUMN IF NOT EXISTS image_upload TEXT;
ALTER TABLE damage_reports ADD COLUMN IF NOT EXISTS comments TEXT;
ALTER TABLE damage_reports ADD COLUMN IF NOT EXISTS location VARCHAR(255);
ALTER TABLE damage_reports ALTER COLUMN category DROP NOT NULL;
ALTER TABLE damage_reports ALTER COLUMN reported_by_name DROP NOT NULL;
ALTER TABLE damage_reports ALTER COLUMN reported_by_email DROP NOT NULL;
ALTER TABLE damage_reports ALTER COLUMN reported_by_dept DROP NOT NULL;

ALTER TABLE damage_comments ADD COLUMN IF NOT EXISTS damage_report_id VARCHAR(50) REFERENCES damage_reports(id) ON DELETE CASCADE;
ALTER TABLE damage_comments ADD COLUMN IF NOT EXISTS author_user_id VARCHAR(50) REFERENCES users(id);
ALTER TABLE damage_comments ALTER COLUMN author DROP NOT NULL;

ALTER TABLE maintenance_tasks ADD COLUMN IF NOT EXISTS damage_report_id VARCHAR(50) REFERENCES damage_reports(id);
ALTER TABLE maintenance_tasks ADD COLUMN IF NOT EXISTS assigned_to_user_id VARCHAR(50) REFERENCES users(id);
ALTER TABLE maintenance_tasks ALTER COLUMN item_name DROP NOT NULL;
ALTER TABLE maintenance_tasks ALTER COLUMN assigned_to DROP NOT NULL;

ALTER TABLE procurement_orders ADD COLUMN IF NOT EXISTS vendor_id VARCHAR(50) REFERENCES vendors(id);
ALTER TABLE procurement_orders ADD COLUMN IF NOT EXISTS requested_by_user_id VARCHAR(50) REFERENCES users(id);
ALTER TABLE procurement_orders ALTER COLUMN item_name DROP NOT NULL;
ALTER TABLE procurement_orders ALTER COLUMN vendor DROP NOT NULL;
ALTER TABLE procurement_orders ALTER COLUMN requested_by DROP NOT NULL;

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_type VARCHAR(50);
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_id VARCHAR(50);

ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS entity_type VARCHAR(50);
ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS entity_id VARCHAR(50);
ALTER TABLE activity_logs ALTER COLUMN user_name DROP NOT NULL;
ALTER TABLE project_allocations ADD COLUMN IF NOT EXISTS allocation_status VARCHAR(50) DEFAULT 'allocated';
ALTER TABLE event_allocations ADD COLUMN IF NOT EXISTS allocation_status VARCHAR(50) DEFAULT 'allocated';

INSERT INTO users (id, name, email, role, department, avatar, status, password_hash)
VALUES
  ('system-super-admin', 'System Super Admin', 'superadmin@makerspace.io', 'super-admin', 'Administration', NULL, 'active', 'demo1234'),
  ('system-admin', 'System Admin', 'admin@makerspace.io', 'admin', 'Administration', NULL, 'active', 'demo1234'),
  ('u-3', 'Jamie Rivera', 'user@makerspace.io', 'user', 'Robotics Lab', NULL, 'active', 'demo1234')
ON CONFLICT (email) DO UPDATE
SET name = EXCLUDED.name,
    role = EXCLUDED.role,
    department = EXCLUDED.department,
    status = EXCLUDED.status,
    password_hash = EXCLUDED.password_hash;
