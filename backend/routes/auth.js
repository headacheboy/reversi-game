const express = require('express');
const bcrypt = require('bcryptjs');
const { createUser, findUserByUsername, findUserById } = require('../models/user');
const { generateToken, authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  if (username.length < 2 || username.length > 20) {
    return res.status(400).json({ error: '用户名长度应为 2-20 个字符' });
  }

  if (password.length < 4) {
    return res.status(400).json({ error: '密码长度至少 4 个字符' });
  }

  const existingUser = findUserByUsername(username);
  if (existingUser) {
    return res.status(400).json({ error: '用户名已存在' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const result = createUser(username, hashedPassword);
  
  const token = generateToken(result.lastInsertRowid);
  res.json({ token, username });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  const user = findUserByUsername(username);
  if (!user) {
    return res.status(400).json({ error: '用户名或密码错误' });
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    return res.status(400).json({ error: '用户名或密码错误' });
  }

  const token = generateToken(user.id);
  res.json({ token, username: user.username });
});

router.get('/me', authMiddleware, (req, res) => {
  const user = findUserById(req.userId);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  res.json({ username: user.username });
});

module.exports = router;
