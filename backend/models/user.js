const { loadData, saveData } = require('./database');

function createUser(username, hashedPassword) {
  const data = loadData();
  const user = {
    id: data.nextUserId,
    username,
    password: hashedPassword,
    createdAt: new Date().toISOString()
  };
  data.users.push(user);
  data.nextUserId++;
  saveData(data);
  return { lastInsertRowid: user.id };
}

function findUserByUsername(username) {
  const data = loadData();
  return data.users.find(u => u.username === username);
}

function findUserById(id) {
  const data = loadData();
  return data.users.find(u => u.id === id);
}

module.exports = { createUser, findUserByUsername, findUserById };
