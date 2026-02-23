const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { createSave, getSavesByUserId, getSaveById, deleteSave } = require('../models/save');

const router = express.Router();

router.use(authMiddleware);

router.post('/', (req, res) => {
  const { name, board, currentPlayer, mode, blackScore, whiteScore } = req.body;

  if (!name || !board) {
    return res.status(400).json({ error: '存档名称和棋盘状态不能为空' });
  }

  const result = createSave(req.userId, name, board, currentPlayer, mode, blackScore, whiteScore);
  res.json({ id: result.lastInsertRowid, message: '保存成功' });
});

router.get('/', (req, res) => {
  const saves = getSavesByUserId(req.userId);
  res.json(saves.map(s => ({
    id: s.id,
    name: s.name,
    mode: s.mode,
    blackScore: s.blackScore,
    whiteScore: s.whiteScore,
    createdAt: s.createdAt
  })));
});

router.get('/:id', (req, res) => {
  const save = getSaveById(parseInt(req.params.id), req.userId);
  if (!save) {
    return res.status(404).json({ error: '存档不存在' });
  }
  res.json({
    id: save.id,
    name: save.name,
    board: JSON.parse(save.board),
    currentPlayer: save.currentPlayer,
    mode: save.mode,
    blackScore: save.blackScore,
    whiteScore: save.whiteScore
  });
});

router.delete('/:id', (req, res) => {
  const result = deleteSave(parseInt(req.params.id), req.userId);
  if (result.changes === 0) {
    return res.status(404).json({ error: '存档不存在' });
  }
  res.json({ message: '删除成功' });
});

module.exports = router;
