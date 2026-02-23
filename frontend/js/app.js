const API = 'http://localhost:3000/api';

let token = localStorage.getItem('token');
let username = localStorage.getItem('username');
let board = [];
let currentPlayer = 1;
let gameMode = 'pvp';
let gameOver = false;
let history = [];

const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],          [0, 1],
  [1, -1],  [1, 0], [1, 1]
];

document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  initGame();
  initSaves();
  if (token) showGamePage();
});

function initAuth() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('login-form').classList.toggle('hidden', tab.dataset.tab !== 'login');
      document.getElementById('register-form').classList.toggle('hidden', tab.dataset.tab !== 'register');
      hideError();
    });
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    await login(username, password);
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const password = document.getElementById('reg-password').value;
    await register(username, password);
  });

  document.getElementById('logout-btn').addEventListener('click', logout);
}

async function login(username, password) {
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setAuth(data.token, data.username);
    showGamePage();
  } catch (err) {
    showError(err.message);
  }
}

async function register(username, password) {
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setAuth(data.token, data.username);
    showGamePage();
  } catch (err) {
    showError(err.message);
  }
}

function setAuth(t, u) {
  token = t;
  username = u;
  localStorage.setItem('token', t);
  localStorage.setItem('username', u);
}

function logout() {
  token = null;
  username = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  document.getElementById('auth-page').classList.remove('hidden');
  document.getElementById('game-page').classList.add('hidden');
}

function showGamePage() {
  document.getElementById('auth-page').classList.add('hidden');
  document.getElementById('game-page').classList.remove('hidden');
  document.getElementById('username-display').textContent = username;
  initBoard();
}

function showError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideError() {
  document.getElementById('auth-error').classList.add('hidden');
}

function initGame() {
  document.getElementById('new-game-btn').addEventListener('click', () => {
    gameMode = document.getElementById('game-mode').value;
    initBoard();
  });

  document.getElementById('game-mode').addEventListener('change', (e) => {
    gameMode = e.target.value;
  });

  document.getElementById('play-again').addEventListener('click', () => {
    document.getElementById('game-over-modal').classList.add('hidden');
    initBoard();
  });

  document.getElementById('undo-btn').addEventListener('click', undo);
}

function initBoard() {
  board = Array(8).fill(null).map(() => Array(8).fill(0));
  board[3][3] = 2;
  board[3][4] = 1;
  board[4][3] = 1;
  board[4][4] = 2;
  currentPlayer = 1;
  gameOver = false;
  history = [];
  renderBoard();
  updateTurnDisplay();
}

function renderBoard() {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  const validMoves = getValidMoves(currentPlayer);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = r;
      cell.dataset.col = c;

      if (board[r][c] !== 0) {
        const piece = document.createElement('div');
        piece.className = `piece ${board[r][c] === 1 ? 'black' : 'white'}`;
        cell.appendChild(piece);
      } else if (!gameOver && validMoves.some(m => m[0] === r && m[1] === c)) {
        cell.classList.add('valid');
      }

      cell.addEventListener('click', () => handleClick(r, c));
      boardEl.appendChild(cell);
    }
  }
  updateScore();
}

function handleClick(r, c) {
  if (gameOver) return;
  if (board[r][c] !== 0) return;
  if (!isValidMove(r, c, currentPlayer)) return;

  makeMove(r, c, currentPlayer);
  
  if (gameMode.startsWith('ai')) {
    setTimeout(aiMove, 500);
  }
}

function makeMove(r, c, player) {
  history.push({
    board: board.map(row => [...row]),
    currentPlayer
  });

  board[r][c] = player;
  const flipped = getFlipped(r, c, player);
  flipped.forEach(([fr, fc]) => {
    board[fr][fc] = player;
  });
  
  currentPlayer = currentPlayer === 1 ? 2 : 1;
  renderBoard();

  if (!hasValidMoves(currentPlayer)) {
    currentPlayer = currentPlayer === 1 ? 2 : 1;
    if (!hasValidMoves(currentPlayer)) {
      endGame();
      return;
    }
  }
  updateTurnDisplay();
}

function undo() {
  if (history.length === 0) return;
  if (gameMode.startsWith('ai') && history.length < 2) return;

  if (gameMode.startsWith('ai')) {
    history.pop();
  }

  const state = history.pop();
  board = state.board;
  currentPlayer = state.currentPlayer;
  gameOver = false;
  renderBoard();
  updateTurnDisplay();
}

function isValidMove(r, c, player) {
  if (board[r][c] !== 0) return false;
  return getFlipped(r, c, player).length > 0;
}

function getFlipped(r, c, player) {
  const opponent = player === 1 ? 2 : 1;
  const flipped = [];

  for (const [dr, dc] of DIRECTIONS) {
    const line = [];
    let nr = r + dr;
    let nc = c + dc;

    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === opponent) {
      line.push([nr, nc]);
      nr += dr;
      nc += dc;
    }

    if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === player) {
      flipped.push(...line);
    }
  }
  return flipped;
}

function getValidMoves(player) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (isValidMove(r, c, player)) {
        moves.push([r, c]);
      }
    }
  }
  return moves;
}

function hasValidMoves(player) {
  return getValidMoves(player).length > 0;
}

function updateScore() {
  let black = 0, white = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === 1) black++;
      else if (board[r][c] === 2) white++;
    }
  }
  document.getElementById('black-score').textContent = black;
  document.getElementById('white-score').textContent = white;
}

function updateTurnDisplay() {
  const text = currentPlayer === 1 ? '黑棋回合' : '白棋回合';
  document.getElementById('current-turn').textContent = text;
}

function endGame() {
  gameOver = true;
  let black = 0, white = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === 1) black++;
      else if (board[r][c] === 2) white++;
    }
  }
  let result;
  if (black > white) result = '黑棋获胜！';
  else if (white > black) result = '白棋获胜！';
  else result = '平局！';
  
  document.getElementById('game-result').textContent = `${result} (${black} : ${white})`;
  document.getElementById('game-over-modal').classList.remove('hidden');
}

function aiMove() {
  if (gameOver || currentPlayer !== 2) return;
  
  const moves = getValidMoves(2);
  if (moves.length === 0) return;

  let move;
  const difficulty = gameMode.split('-')[1];

  if (difficulty === 'easy') {
    move = moves[Math.floor(Math.random() * moves.length)];
  } else if (difficulty === 'medium') {
    move = getBestMove(moves, 2);
  } else {
    move = getBestMove(moves, 4);
  }

  makeMove(move[0], move[1], 2);
}

function getBestMove(moves, depth) {
  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const [r, c] of moves) {
    const boardCopy = board.map(row => [...row]);
    board[r][c] = 2;
    getFlipped(r, c, 2).forEach(([fr, fc]) => board[fr][fc] = 2);
    
    const score = minimax(board, depth - 1, -Infinity, Infinity, false);
    board = boardCopy;

    if (score > bestScore) {
      bestScore = score;
      bestMove = [r, c];
    }
  }
  return bestMove;
}

function minimax(boardState, depth, alpha, beta, isMax) {
  if (depth === 0) return evaluate(boardState);

  const player = isMax ? 2 : 1;
  const moves = [];
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (boardState[r][c] === 0 && getFlippedOnBoard(boardState, r, c, player).length > 0) {
        moves.push([r, c]);
      }
    }
  }

  if (moves.length === 0) return evaluate(boardState);

  if (isMax) {
    let maxScore = -Infinity;
    for (const [r, c] of moves) {
      const newBoard = boardState.map(row => [...row]);
      newBoard[r][c] = 2;
      getFlippedOnBoard(newBoard, r, c, 2).forEach(([fr, fc]) => newBoard[fr][fc] = 2);
      const score = minimax(newBoard, depth - 1, alpha, beta, false);
      maxScore = Math.max(maxScore, score);
      alpha = Math.max(alpha, score);
      if (beta <= alpha) break;
    }
    return maxScore;
  } else {
    let minScore = Infinity;
    for (const [r, c] of moves) {
      const newBoard = boardState.map(row => [...row]);
      newBoard[r][c] = 1;
      getFlippedOnBoard(newBoard, r, c, 1).forEach(([fr, fc]) => newBoard[fr][fc] = 1);
      const score = minimax(newBoard, depth - 1, alpha, beta, true);
      minScore = Math.min(minScore, score);
      beta = Math.min(beta, score);
      if (beta <= alpha) break;
    }
    return minScore;
  }
}

function getFlippedOnBoard(boardState, r, c, player) {
  const opponent = player === 1 ? 2 : 1;
  const flipped = [];

  for (const [dr, dc] of DIRECTIONS) {
    const line = [];
    let nr = r + dr;
    let nc = c + dc;

    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && boardState[nr][nc] === opponent) {
      line.push([nr, nc]);
      nr += dr;
      nc += dc;
    }

    if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && boardState[nr][nc] === player) {
      flipped.push(...line);
    }
  }
  return flipped;
}

function evaluate(boardState) {
  const corners = [[0,0], [0,7], [7,0], [7,7]];
  const edges = [];
  for (let i = 0; i < 8; i++) {
    edges.push([0, i], [7, i], [i, 0], [i, 7]);
  }

  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (boardState[r][c] === 2) {
        score += 1;
        if (corners.some(([cr, cc]) => cr === r && cc === c)) score += 25;
        else if (edges.some(([er, ec]) => er === r && ec === c)) score += 5;
      } else if (boardState[r][c] === 1) {
        score -= 1;
        if (corners.some(([cr, cc]) => cr === r && cc === c)) score -= 25;
        else if (edges.some(([er, ec]) => er === r && ec === c)) score -= 5;
      }
    }
  }
  return score;
}

function initSaves() {
  document.getElementById('save-btn').addEventListener('click', () => {
    document.getElementById('save-dialog').classList.remove('hidden');
    document.getElementById('save-name').value = '';
  });

  document.getElementById('cancel-save').addEventListener('click', () => {
    document.getElementById('save-dialog').classList.add('hidden');
  });

  document.getElementById('confirm-save').addEventListener('click', saveGame);

  document.getElementById('load-btn').addEventListener('click', loadSaves);

  document.getElementById('close-modal').addEventListener('click', () => {
    document.getElementById('save-modal').classList.add('hidden');
  });
}

async function saveGame() {
  const name = document.getElementById('save-name').value.trim();
  if (!name) {
    alert('请输入存档名称');
    return;
  }

  let black = 0, white = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === 1) black++;
      else if (board[r][c] === 2) white++;
    }
  }

  try {
    const res = await fetch(`${API}/game`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name,
        board: JSON.stringify(board),
        currentPlayer,
        mode: gameMode,
        blackScore: black,
        whiteScore: white
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    document.getElementById('save-dialog').classList.add('hidden');
    alert('保存成功！');
  } catch (err) {
    alert('保存失败: ' + err.message);
  }
}

async function loadSaves() {
  try {
    const res = await fetch(`${API}/game`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const saves = await res.json();
    if (!res.ok) throw new Error(saves.error);

    const listEl = document.getElementById('save-list');
    listEl.innerHTML = '';

    if (saves.length === 0) {
      listEl.innerHTML = '<p style="color:#888;text-align:center">暂无存档</p>';
    } else {
      saves.forEach(save => {
        const item = document.createElement('div');
        item.className = 'save-item';
        item.innerHTML = `
          <div>
            <strong>${save.name}</strong>
            <small> ${save.mode} | ${save.blackScore}:${save.whiteScore}</small>
          </div>
          <div>
            <button class="load-btn" data-id="${save.id}">加载</button>
            <button class="delete-btn" data-id="${save.id}">删除</button>
          </div>
        `;
        listEl.appendChild(item);
      });

      listEl.querySelectorAll('.load-btn').forEach(btn => {
        btn.addEventListener('click', () => loadGame(btn.dataset.id));
      });

      listEl.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => deleteSave(btn.dataset.id));
      });
    }

    document.getElementById('save-modal').classList.remove('hidden');
  } catch (err) {
    alert('加载存档列表失败: ' + err.message);
  }
}

async function loadGame(id) {
  try {
    const res = await fetch(`${API}/game/${id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    board = data.board;
    currentPlayer = data.currentPlayer;
    gameMode = data.mode;
    gameOver = false;
    history = [];

    document.getElementById('game-mode').value = gameMode;
    document.getElementById('save-modal').classList.add('hidden');
    renderBoard();
    updateTurnDisplay();
  } catch (err) {
    alert('加载存档失败: ' + err.message);
  }
}

async function deleteSave(id) {
  if (!confirm('确定删除此存档？')) return;

  try {
    const res = await fetch(`${API}/game/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    loadSaves();
  } catch (err) {
    alert('删除失败: ' + err.message);
  }
}
