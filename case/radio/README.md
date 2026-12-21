# Test case "radio"

Simulates radio and menu controls:

- **radio/r** - frequency, volume, signal, and station text
- **value/volume** and **value/frequency** - radio value controls
- **switch/mono**, **switch/mute**, and **switch/bassboost** - radio switches
- **menu/0** - menu selection state
- **button/HR3** and **webbutton/hrinfo** - preset buttons
- **displaytext/*** - radio display items

The simulator records requested radio values and does not control a real radio.

Run `node app.js --case=radio` and open `http://localhost:3123/board.htm`.
Run the board integration tests with `npm run test:board:radio`.
