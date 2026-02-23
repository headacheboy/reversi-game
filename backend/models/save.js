const { loadData, saveData } = require('./database');

function createSave(userId, name, board, currentPlayer, mode, blackScore, whiteScore) {
  const data = loadData();
  const save = {
    id: data.nextSaveId,
    userId,
    name,
    board: typeof board === 'string' ? board : JSON.stringify(board),
    currentPlayer,
    mode,
    blackScore,
    whiteScore,
    createdAt: new Date().toISOString()
  };
  data.saves.push(save);
  data.nextSaveId++;
  saveData(data);
  return { lastInsertRowid: save.id };
}

function getSavesByUserId(userId) {
  const data = loadData();
  return data.saves
    .filter(s => s.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getSaveById(id, userId) {
  const data = loadData();
  return data.saves.find(s => s.id === id && s.userId === userId);
}

function deleteSave(id, userId) {
  const data = loadData();
  const index = data.saves.findIndex(s => s.id === id && s.userId === userId);
  if (index !== -1) {
    data.saves.splice(index, 1);
    saveData(data);
    return { changes: 1 };
  }
  return { changes: 0 };
}

module.exports = { createSave, getSavesByUserId, getSaveById, deleteSave };
