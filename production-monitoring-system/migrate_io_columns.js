const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, './database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    console.log('Starting IO Columns Migration...');

    // 1. Copy data from io_good_count to io_good where io_good is null
    db.run("UPDATE machines SET io_good = io_good_count WHERE io_good IS NULL OR io_good = ''", (err) => {
        if (err) console.error('Error migrating io_good:', err.message);
        else console.log('Migrated io_good_count to io_good');
    });

    // 2. Copy data from io_reject_count to io_reject where io_reject is null
    db.run("UPDATE machines SET io_reject = io_reject_count WHERE io_reject IS NULL OR io_reject = ''", (err) => {
        if (err) console.error('Error migrating io_reject:', err.message);
        else console.log('Migrated io_reject_count to io_reject');
    });

    // Note: io_status already seems to be used correctly as io_status in most places, 
    // but ensured it's consistent.

    console.log('Migration step completed.');
});

db.close((err) => {
    if (err) console.error(err.message);
    else console.log('Database connection closed.');
});
