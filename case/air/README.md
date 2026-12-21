# Test case "air"

Simulates air and environment sensors:

* **dallas/s2** - temperature value
* **dht/on** - temperature and humidity values
* **reference/temp** - target temperature reference
* **digitalout/heater** - heater output
* **value/target** - target temperature control
* **button/manual** - manual button card

The simulator provides initial DHT and Dallas values and records actions.

Run `node app.js --case=air` and open `http://localhost:3123/board.htm`.
Run the board integration tests with `npm run test:board:air`.
