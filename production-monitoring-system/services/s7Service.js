const nodes7 = require('nodes7');

class S7Service {
    constructor() {
        this.conns = {}; // Map of machineId -> S7Connection
    }

    async connect(machine) {
        if (this.conns[machine.id]) return;

        return new Promise((resolve, reject) => {
            const conn = new nodes7();
            conn.initiateConnection({
                port: machine.port || 102,
                host: machine.ip_address,
                rack: machine.rack || 0,
                slot: machine.slot || 1 // S7-1200/1500 typically slot 1
            }, (err) => {
                if (err) {
                    console.error(`Failed to connect to S7 PLC ${machine.machine_name}:`, err);
                    resolve(false);
                } else {
                    console.log(`Connected to S7 PLC: ${machine.machine_name}`);

                    // Define translation variables
                    // Assuming DB1 is used
                    conn.setTranslationCB((tag) => {
                        return this.getTranslation(tag);
                    });

                    // Add items to read based on configuration (defaults to DB1,INT0, DB1,INT2, DB1,INT4)
                    const tagGood = machine.io_good || 'DB1,INT0';
                    const tagReject = machine.io_reject || 'DB1,INT2';
                    const tagStatus = machine.io_status || 'DB1,INT4';

                    conn.addItems([tagGood, tagReject, tagStatus]);

                    this.conns[machine.id] = conn;
                    resolve(true);
                }
            });
        });
    }

    getTranslation(tag) {
        // Simple mapping if needed, nodes7 handles most standard syntax 'DB1,INT0'
        return tag;
    }

    async readData(machine) {
        if (!this.conns[machine.id]) {
            await this.connect(machine);
        }

        const conn = this.conns[machine.id];
        if (!conn) return null;

        const tagGood = machine.io_good || 'DB1,INT0';
        const tagReject = machine.io_reject || 'DB1,INT2';
        const tagStatus = machine.io_status || 'DB1,INT4';

        return new Promise((resolve) => {
            conn.readAllItems((err, values) => {
                if (err) {
                    console.error(`Error reading S7 PLC ${machine.machine_name}:`, err);
                    this.closeConnection(machine.id);
                    resolve(null);
                } else {
                    // values is object { 'DB1,INT0': 123, ... }
                    resolve({
                        good_count: values[tagGood] || 0,
                        reject_count: values[tagReject] || 0,
                        status: values[tagStatus] === 1 ? 'RUN' : 'STOP'
                    });
                }
            });
        });
    }

    closeConnection(machineId) {
        if (this.conns[machineId]) {
            try {
                this.conns[machineId].dropConnection();
                console.log(`Dropped S7 connection for machine ${machineId}`);
            } catch (err) {
                console.error(`Error dropping S7 connection for machine ${machineId}:`, err);
            }
            delete this.conns[machineId];
        }
    }
}


module.exports = new S7Service();
