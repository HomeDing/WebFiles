# Test case "rf"

Simulates the configured `rfsend` elements, including an off-only sender.
The simulator records the last requested value; it does not transmit RF signals
or verify that a receiver changed state.

Run `npm run build:server` before starting the simulator or the tests.
Run `node app.js --case=rf` and open `http://localhost:3123/board.htm`.
Run the integration tests with `npm run test:board:rf`.
