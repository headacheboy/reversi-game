const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, '../../data/game.json');

function loadData() {
  if (!fs.existsSync(dataPath)) {
    return { users: [], saves: [], nextUserId: 1, nextSaveId: 1 };
  }
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

function saveData(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

module.exports = { loadData, saveData };
