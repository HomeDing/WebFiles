# Test case "rf"

Simulates the configured `rfsend` elements, including an off-only sender, and an
`rfcodes` receiver with a sample received code. The simulator records requested
values; it does not transmit RF signals or model incoming RF signals.

Run `npm run build:server` before starting the simulator or the tests.
Run `node app.js --case=rf` and open `http://localhost:3123/board.htm`.
Run the integration tests with `npm run test:board:rf`.
