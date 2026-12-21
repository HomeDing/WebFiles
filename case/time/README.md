# Test case "time"

Simulates `dstime/rtc`, `ntptime/network`, and `timer/main` using the server's clock.

Run `node app.js --case=time` and open `http://localhost:3123/board.htm#sys=true`.
The mock reports the server time; it does not change the system clock when an action is sent.

Run the board integration tests with `npm run test:board:time`.
