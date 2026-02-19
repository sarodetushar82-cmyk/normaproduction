const db = require('./config/db');

async function check() {
    try {
        console.log('--- Shifts ---');
        const [shifts] = await db.query('SELECT * FROM shifts');
        console.table(shifts);

        console.log('--- Machines ---');
        const [machines] = await db.query('SELECT * FROM machines');
        console.table(machines);

        console.log('--- Recent Production Data ---');
        const [data] = await db.query('SELECT * FROM production_data ORDER BY timestamp DESC LIMIT 10');
        console.table(data);

        console.log('--- Users ---');
        const [users] = await db.query('SELECT id, username, role FROM users');
        console.table(users);

        // Check if CURRENT_TIME works as expected
        const [timeCheck] = await db.query("SELECT CURRENT_TIME as now, (SELECT id FROM shifts WHERE CURRENT_TIME BETWEEN start_time AND end_time LIMIT 1) as shift_id");
        console.log('Current Time Check:', timeCheck);

    } catch (err) {
        console.error('Check Error:', err);
    }
}

check();
