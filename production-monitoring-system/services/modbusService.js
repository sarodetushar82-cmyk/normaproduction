const ModbusRTU = require("modbus-serial");

class ModbusService {
    constructor() {
        this.clients = {}; // Map of machineId -> ModbusClient
    }

    async connect(machine) {
        if (!this.clients[machine.id]) {
            const client = new ModbusRTU();
            try {
                await client.connectTCP(machine.ip_address, { port: machine.port || 502 });
                client.setID(1); // Default Slave ID 1
                this.clients[machine.id] = client;
                console.log(`Connected to Modbus PLC: ${machine.machine_name} (${machine.ip_address})`);
            } catch (err) {
                console.error(`Failed to connect to Modbus PLC ${machine.machine_name}:`, err.message);
                delete this.clients[machine.id]; // Ensure cleanup on fail
            }
        }
    }

    async readData(machine) {
        if (!this.clients[machine.id]) {
            await this.connect(machine);
        }

        const client = this.clients[machine.id];
        if (!client) return null;

        try {
            // Read registers based on configuration (defaults to 0, 1, 2)
            const addrGood = parseInt(machine.io_good) || 0;
            const addrReject = parseInt(machine.io_reject) || 1;
            const addrStatus = parseInt(machine.io_status) || 2;

            // Find max address to know how many to read
            const maxAddr = Math.max(addrGood, addrReject, addrStatus);
            const { data } = await client.readHoldingRegisters(0, maxAddr + 1);

            return {
                good_count: data[addrGood],
                reject_count: data[addrReject],
                status: data[addrStatus] === 1 ? 'RUN' : 'STOP'
            };
        } catch (err) {
            console.error(`Error reading Modbus PLC ${machine.machine_name}:`, err.message);
            this.closeConnection(machine.id);
            return null;
        }
    }

    closeConnection(machineId) {
        if (this.clients[machineId]) {
            try {
                this.clients[machineId].close();
                console.log(`Closed Modbus connection for machine ${machineId}`);
            } catch (err) {
                console.error(`Error closing Modbus connection for machine ${machineId}:`, err.message);
            }
            delete this.clients[machineId];
        }
    }
}


module.exports = new ModbusService();
