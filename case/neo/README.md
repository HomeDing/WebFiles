# Test case "neo"

Simulates NeoPixel-style LED elements:

- **neo/bar** - stripe color and effect settings
- **color/0** - RGB color configuration
- **switch/en** - enable switch
- **scene/day** and **scene/night** - scene definitions

Run `node app.js --case=neo` and open `http://localhost:3123/board.htm`.
Run the board integration tests with `npm run test:board:neo`.
