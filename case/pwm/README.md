# Test case "pwm"

Simulates two PWM outputs, one with an explicit range and one using the card's
default range of 255. The mock records values without controlling hardware.

Run `npm run build:server`, then `node app.js --case=pwm` and open
`http://localhost:3123/board.htm`. Run the integration tests with
`npm run test:board:pwm`.
