// Where the tests find the app. Set PRISM_URL to test another copy.
const path = require('path');
module.exports = process.env.PRISM_URL || 'file://' + path.resolve(__dirname, '../app/src/main/assets/index.html');
