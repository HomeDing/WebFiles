# Test case "clock"

Simulates a clock display:

- **tm1637/0** - time value and brightness
- **time/clock** - browser/server time source
- **value/bright** - brightness control

The simulator updates the mock state when clock actions are requested.

Run `node app.js --case=clock` and open `http://localhost:3123/board.htm`.
Run the board integration tests with `npm run test:board:clock`.
