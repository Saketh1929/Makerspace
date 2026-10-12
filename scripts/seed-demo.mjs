import { Pool } from 'pg';

const dbUrl = new URL(process.env.DATABASE_URL);
dbUrl.searchParams.delete('sslmode');

const pool = new Pool({
  connectionString: dbUrl.toString(),
  ssl: { rejectUnauthorized: false },
});

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if demo data exists
    const checkRes = await client.query(`SELECT COUNT(*) FROM inventory_items`);
    if (parseInt(checkRes.rows[0].count) > 0) {
      console.log('Demo data already exists (inventory not empty). Stopping execution to avoid duplicates.');
      return;
    }

    console.log('Starting seed...');

    // Fetch users
    const usersRes = await client.query('SELECT * FROM users');
    if (usersRes.rows.length === 0) {
      throw new Error('No users found in database. Seed requires existing users.');
    }
    
    // Choose specific users
    const adminUser = usersRes.rows.find(u => u.role === 'admin') || usersRes.rows[0];
    const normalUser = usersRes.rows.find(u => u.role === 'user') || usersRes.rows[0];
    const superAdmin = usersRes.rows.find(u => u.role === 'super-admin') || usersRes.rows[0];

    // 1. Vendors (3)
    const vendors = [
      { id: 'v-1', name: 'Robu.in', contact: 'Sales', email: 'sales@robu.in', phone: '+91 9876543210' },
      { id: 'v-2', name: 'Mouser Electronics', contact: 'Support', email: 'india@mouser.com', phone: '+91 80 4265 0000' },
      { id: 'v-3', name: 'RS Components', contact: 'Service', email: 'sales@rs-components.co.in', phone: '+91 120 451 9100' }
    ];
    for (const v of vendors) {
      await client.query(
        `INSERT INTO vendors (id, vendor_name, contact_person, email, phone) VALUES ($1, $2, $3, $4, $5)`,
        [v.id, v.name, v.contact, v.email, v.phone]
      );
    }
    console.log('Inserted 3 Vendors.');

    // 2. Inventory Items (15)
    // Locations: Alpha Space, Beta, Delta, Gamma, Gamma Square, Kensan, Kojo, VDC
    const items = [
      { id: 'i-1', name: '3D Printer - Prusa MK4', type: 'asset', category: '3D Printers', status: 'Available', location: 'Alpha Space', qty: 1 },
      { id: 'i-2', name: 'Arduino Uno R4', type: 'tool_pool', category: 'Microcontrollers', status: 'Assigned', location: 'Beta', qty: 1 },
      { id: 'i-3', name: 'Raspberry Pi 5', type: 'asset', category: 'Microcontrollers', status: 'Available', location: 'Delta', qty: 1 },
      { id: 'i-4', name: 'ESP32 Development Board', type: 'tool_pool', category: 'Microcontrollers', status: 'Damaged', location: 'Gamma', qty: 1 },
      { id: 'i-5', name: 'Digital Multimeter', type: 'asset', category: 'Testing', status: 'Available', location: 'Gamma Square', qty: 1 },
      { id: 'i-6', name: 'Oscilloscope', type: 'asset', category: 'Testing', status: 'Maintenance', location: 'Kensan', qty: 1 },
      { id: 'i-7', name: 'Soldering Station', type: 'asset', category: 'Tools', status: 'Available', location: 'Kojo', qty: 1 },
      { id: 'i-8', name: 'Laser Cutter', type: 'asset', category: 'Fabrication', status: 'Available', location: 'VDC', qty: 1 },
      { id: 'i-9', name: 'CNC Router', type: 'asset', category: 'Fabrication', status: 'Maintenance', location: 'Alpha Space', qty: 1 },
      { id: 'i-10', name: 'PLA Filament Black', type: 'consumable', category: 'Materials', status: 'Available', location: 'Beta', qty: 10 },
      { id: 'i-11', name: 'PLA Filament White', type: 'consumable', category: 'Materials', status: 'Available', location: 'Delta', qty: 10 },
      { id: 'i-12', name: 'Breadboard Kit', type: 'tool_pool', category: 'Components', status: 'Assigned', location: 'Gamma', qty: 5 },
      { id: 'i-13', name: 'Servo Motor Kit', type: 'tool_pool', category: 'Components', status: 'Available', location: 'Gamma Square', qty: 3 },
      { id: 'i-14', name: 'Vernier Caliper', type: 'tool_pool', category: 'Tools', status: 'Available', location: 'Kensan', qty: 4 },
      { id: 'i-15', name: 'Cordless Drill', type: 'asset', category: 'Tools', status: 'Assigned', location: 'Kojo', qty: 1 }
    ];
    for (const item of items) {
      await client.query(
        `INSERT INTO inventory_items (id, name, type, category, status, location, quantity, total_quantity, available_quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [item.id, item.name, item.type, item.category, item.status, item.location, item.qty, item.qty, item.status === 'Available' ? item.qty : 0]
      );
    }
    console.log('Inserted 15 Inventory Items.');

    // 3. Projects (3)
    const projects = [
      { id: 'p-1', name: 'Smart Irrigation System', desc: 'IoT based smart irrigation', cat: 'IoT', status: 'active', res: 2, team: 3 },
      { id: 'p-2', name: 'Autonomous Delivery Robot', desc: 'Self driving robot for campus delivery', cat: 'Robotics', status: 'active', res: 4, team: 4 },
      { id: 'p-3', name: 'AI Attendance System', desc: 'Face recognition attendance tracker', cat: 'AI/ML', status: 'planning', res: 1, team: 2 }
    ];
    for (const p of projects) {
      await client.query(
        `INSERT INTO projects (id, name, description, category, status, progress, resources, team_members, start_date, end_date, lead_user_id, lead, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [p.id, p.name, p.desc, p.cat, p.status, 20, p.res, p.team, new Date().toISOString(), new Date(Date.now() + 86400000 * 30).toISOString(), normalUser.id, normalUser.name, adminUser.id]
      );
      
      // Add stage
      await client.query(
        `INSERT INTO project_stages (id, project_id, stage_name, stage_order, status) VALUES ($1, $2, $3, $4, $5)`,
        [`ps-${p.id}`, p.id, 'Design Phase', 1, 'In Progress']
      );

      // Add member
      await client.query(
        `INSERT INTO project_members (id, project_id, user_id, role) VALUES ($1, $2, $3, $4)`,
        [`pm-${p.id}`, p.id, normalUser.id, 'Lead']
      );
      
      // Allocations
      await client.query(
        `INSERT INTO project_allocations (id, project_id, resource_id, quantity, allocated_by_user_id) VALUES ($1, $2, $3, $4, $5)`,
        [`pa-${p.id}`, p.id, items[0].id, 1, adminUser.id]
      );
    }
    console.log('Inserted 3 Projects.');

    // 4. Events (3)
    const events = [
      { id: 'e-1', title: 'Arduino Bootcamp', desc: 'Learn basics of Arduino', cat: 'Workshop', status: 'scheduled', loc: 'Alpha Space', cap: 20 },
      { id: 'e-2', title: '3D Printing Workshop', desc: 'Introduction to 3D printing', cat: 'Workshop', status: 'in-progress', loc: 'Beta', cap: 15 },
      { id: 'e-3', title: 'Startup Pitch Day', desc: 'Pitch your ideas', cat: 'Competition', status: 'scheduled', loc: 'VDC', cap: 50 }
    ];
    for (const e of events) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() + 5);
      const endDate = new Date(startDate.getTime() + 7200000);
      
      await client.query(
        `INSERT INTO events (id, event_number, title, description, category, status, start_date, end_date, location, organizer_id, max_attendees)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [e.id, `EVT-${Math.floor(Math.random()*10000)}`, e.title, e.desc, e.cat, e.status, startDate.toISOString(), endDate.toISOString(), e.loc, adminUser.id, e.cap]
      );
      
      // Registrations
      await client.query(
        `INSERT INTO event_registrations (id, event_id, user_id, status) VALUES ($1, $2, $3, $4)`,
        [`er-${e.id}`, e.id, normalUser.id, 'confirmed']
      );
      
      // Allocations
      await client.query(
        `INSERT INTO event_allocations (id, event_id, resource_id, quantity) VALUES ($1, $2, $3, $4)`,
        [`ea-${e.id}`, e.id, items[1].id, 1]
      );
    }
    console.log('Inserted 3 Events.');

    // 5. Requests (8)
    // 3 Pending, 3 Approved, 1 Rejected, 1 Returned
    const reqs = [
      { id: 'req-1', status: 'pending', item: items[0] }, // Prusa
      { id: 'req-2', status: 'pending', item: items[1] }, // Arduino
      { id: 'req-3', status: 'pending', item: items[2] }, // RasPi
      { id: 'req-4', status: 'approved', item: items[3] }, // ESP32
      { id: 'req-5', status: 'approved', item: items[4] }, // Multimeter
      { id: 'req-6', status: 'approved', item: items[5] }, // Oscilloscope
      { id: 'req-7', status: 'rejected', item: items[6] }, // Soldering Station
      { id: 'req-8', status: 'returned', item: items[7] }  // Laser Cutter
    ];

    for (const r of reqs) {
      await client.query(
        `INSERT INTO requests (id, request_number, type, title, description, status, priority, requested_by_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [r.id, `REQ-${Math.floor(Math.random()*10000)}`, 'borrow', `Request for ${r.item.name}`, 'Project work', r.status, 'high', normalUser.id]
      );

      await client.query(
        `INSERT INTO request_items (id, request_id, item_id, quantity, unit) VALUES ($1, $2, $3, $4, $5)`,
        [`ri-${r.id}`, r.id, r.item.id, 1, 'pcs']
      );

      if (r.status === 'approved' || r.status === 'returned') {
        // Create resource assignments
        await client.query(
          `INSERT INTO resource_assignments (id, item_id, quantity, assigned_to_user_id, assigned_to_id, status)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [`ra-${r.id}`, r.item.id, 1, normalUser.id, normalUser.id, r.status === 'returned' ? 'returned' : 'active']
        );
      }
      
      if (r.status === 'returned') {
        await client.query(
          `INSERT INTO resource_returns (id, assignment_id, requested_by, status)
           VALUES ($1, $2, $3, $4)`,
          [`rr-${r.id}`, `ra-${r.id}`, normalUser.id, 'approved']
        );
      }
    }
    console.log('Inserted 8 Requests.');

    // 6. Maintenance Tasks (4)
    const tasks = [
      { id: 'm-1', item: items[8], type: 'repair', name: 'Nozzle Replacement' }, // CNC
      { id: 'm-2', item: items[5], type: 'calibration', name: 'Oscilloscope Calibration' },
      { id: 'm-3', item: items[8], type: 'preventive', name: 'CNC Lubrication' },
      { id: 'm-4', item: items[7], type: 'inspection', name: 'Safety Inspection' }
    ];
    for (const t of tasks) {
      await client.query(
        `INSERT INTO maintenance_tasks (id, item_id, type, status, priority, description, location, scheduled_date, estimated_duration)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [t.id, t.item.id, t.type, 'in-progress', 'high', t.name, t.item.location, new Date().toISOString(), '2 hours']
      );
    }
    console.log('Inserted 4 Maintenance Tasks.');

    // 7. Damage Reports (3)
    const damages = [
      { id: 'd-1', item: items[3], name: 'Broken USB Port', sev: 'high' },
      { id: 'd-2', item: items[5], name: 'Loose Power Cable', sev: 'medium' },
      { id: 'd-3', item: items[0], name: 'Filament Jam', sev: 'low' }
    ];
    for (const d of damages) {
      await client.query(
        `INSERT INTO damage_reports (id, report_number, item_id, severity, description, status, reported_by_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [d.id, `DR-${Math.floor(Math.random()*10000)}`, d.item.id, d.sev, d.name, 'reported', normalUser.id]
      );
    }
    console.log('Inserted 3 Damage Reports.');

    // 8. Procurement Orders (5)
    const proc = [
      { id: 'po-1', name: 'Arduino Uno Boards', vId: 'v-1', qty: 10, cost: 15000 },
      { id: 'po-2', name: 'ESP32 Development Boards', vId: 'v-2', qty: 20, cost: 8000 },
      { id: 'po-3', name: 'PLA Filament', vId: 'v-3', qty: 5, cost: 5000 },
      { id: 'po-4', name: 'Stepper Motors', vId: 'v-1', qty: 15, cost: 12000 },
      { id: 'po-5', name: 'Sensors', vId: 'v-2', qty: 50, cost: 25000 }
    ];
    for (const p of proc) {
      await client.query(
        `INSERT INTO procurement_orders (id, order_number, item_name, vendor_id, quantity, unit, status, priority, estimated_cost, requested_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [p.id, `PO-${Math.floor(Math.random()*10000)}`, p.name, p.vId, p.qty, 'pcs', 'pending', 'medium', p.cost, adminUser.id]
      );
    }
    console.log('Inserted 5 Procurement Orders.');

    // 9. Notifications (5)
    const notifs = [
      { id: 'n-1', cat: 'request', title: 'Request Approved', desc: 'Your request for ESP32 has been approved.' },
      { id: 'n-2', cat: 'inventory', title: 'Asset Assigned', desc: 'Digital Multimeter assigned.' },
      { id: 'n-3', cat: 'maintenance', title: 'Maintenance Scheduled', desc: 'Oscilloscope Calibration scheduled.' },
      { id: 'n-4', cat: 'event', title: 'Event Reminder', desc: 'Arduino Bootcamp is starting soon.' },
      { id: 'n-5', cat: 'procurement', title: 'Procurement Order Delivered', desc: 'PLA Filament delivered.' }
    ];
    for (const n of notifs) {
      await client.query(
        `INSERT INTO notifications (id, user_id, category, priority, title, description)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [n.id, normalUser.id, n.cat, 'high', n.title, n.desc]
      );
    }
    console.log('Inserted 5 Notifications.');

    // 10. Activity Logs (5)
    const logs = [
      { id: 'l-1', type: 'request', title: 'Request Created', desc: 'Request for Prusa MK4 created by Jamie' },
      { id: 'l-2', type: 'maintenance', title: 'Maintenance Started', desc: 'Nozzle replacement started' },
      { id: 'l-3', type: 'damage', title: 'Damage Reported', desc: 'Broken USB Port reported' },
      { id: 'l-4', type: 'procurement', title: 'Order Placed', desc: 'PO for Arduino Uno placed' },
      { id: 'l-5', type: 'event', title: 'New Registration', desc: 'Jamie registered for Arduino Bootcamp' }
    ];
    for (const l of logs) {
      await client.query(
        `INSERT INTO activity_logs (id, type, title, description, user_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [l.id, l.type, l.title, l.desc, normalUser.id]
      );
    }
    console.log('Inserted 5 Activity Logs.');

    await client.query('COMMIT');
    console.log('Demo seed completed successfully!');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
