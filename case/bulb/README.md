# Test case "bulb"

Simulates a configurable bulb setup:

- **color/0** - RGBW color and brightness
- **my9291/0** - LED output state
- **switch/0** - bulb enable switch
- **select/scenes** - configured scene selector
- **scene/*** - named scene sequences

The simulator records action requests and updates matching element state.

Run `node app.js --case=bulb` and open `http://localhost:3123/board.htm`.
Run the board integration tests with `npm run test:board:bulb`.
