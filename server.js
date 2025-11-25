const express = require('express');
const cors = require('cors');
const path = require('path');
const { initialize, all, get, run } = require('./src/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const prioridadePermitida = ['baixa', 'media', 'alta'];
const statusPermitido = ['a_fazer', 'fazendo', 'pronto'];

const validarUsuario = ({ nome, email, setor }) => {
  if (!nome || !email || !setor) {
    return 'Todos os campos de usuário são obrigatórios.';
  }

  if (!emailRegex.test(email)) {
    return 'Formato de e-mail inválido.';
  }

  return null;
};

const validarTarefa = ({ descricao, setor, prioridade, status, usuario_id }) => {
  if (!descricao || !setor || !prioridade || !usuario_id) {
    return 'Descrição, setor, prioridade e usuário são obrigatórios.';
  }

  if (!prioridadePermitida.includes(prioridade)) {
    return 'Prioridade inválida.';
  }

  if (status && !statusPermitido.includes(status)) {
    return 'Status inválido.';
  }

  return null;
};

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/users', async (_req, res) => {
  try {
    const users = await all('SELECT * FROM users ORDER BY nome ASC');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao listar usuários.', detail: error.message });
  }
});

app.post('/api/users', async (req, res) => {
  const erro = validarUsuario(req.body);
  if (erro) {
    return res.status(400).json({ message: erro });
  }

  try {
    const { nome, email, setor } = req.body;
    const existente = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existente) {
      return res.status(409).json({ message: 'Já existe um usuário com este e-mail.' });
    }

    const resultado = await run(
      'INSERT INTO users (nome, email, setor) VALUES (?, ?, ?)',
      [nome.trim(), email.trim(), setor.trim()],
    );
    const novoUsuario = await get('SELECT * FROM users WHERE id = ?', [resultado.id]);
    res.status(201).json(novoUsuario);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao cadastrar usuário.', detail: error.message });
  }
});

app.get('/api/tasks', async (_req, res) => {
  try {
    const tasks = await all(
      `SELECT
        tasks.*,
        users.nome AS usuario_nome,
        users.email AS usuario_email
      FROM tasks
      JOIN users ON users.id = tasks.usuario_id
      ORDER BY
        CASE tasks.status
          WHEN 'a_fazer' THEN 1
          WHEN 'fazendo' THEN 2
          WHEN 'pronto' THEN 3
        END,
        tasks.created_at DESC`,
    );
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao listar tarefas.', detail: error.message });
  }
});

app.post('/api/tasks', async (req, res) => {
  const erro = validarTarefa(req.body);
  if (erro) {
    return res.status(400).json({ message: erro });
  }

  try {
    const { descricao, setor, prioridade, status = 'a_fazer', usuario_id } = req.body;
    const usuario = await get('SELECT id FROM users WHERE id = ?', [usuario_id]);
    if (!usuario) {
      return res.status(404).json({ message: 'Usuário informado não foi encontrado.' });
    }

    const resultado = await run(
      `INSERT INTO tasks (descricao, setor, prioridade, status, usuario_id)
       VALUES (?, ?, ?, ?, ?)`,
      [descricao.trim(), setor.trim(), prioridade, status, usuario_id],
    );

    const novaTarefa = await get(
      `SELECT tasks.*, users.nome AS usuario_nome, users.email AS usuario_email
       FROM tasks JOIN users ON users.id = tasks.usuario_id
       WHERE tasks.id = ?`,
      [resultado.id],
    );
    res.status(201).json(novaTarefa);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao cadastrar tarefa.', detail: error.message });
  }
});

app.put('/api/tasks/:id', async (req, res) => {
  const erro = validarTarefa(req.body);
  if (erro) {
    return res.status(400).json({ message: erro });
  }

  const { id } = req.params;
  const { descricao, setor, prioridade, status = 'a_fazer', usuario_id } = req.body;

  if (!statusPermitido.includes(status)) {
    return res.status(400).json({ message: 'Status inválido.' });
  }

  try {
    const existente = await get('SELECT id FROM tasks WHERE id = ?', [id]);
    if (!existente) {
      return res.status(404).json({ message: 'Tarefa não encontrada.' });
    }

    await run(
      `UPDATE tasks
       SET descricao = ?, setor = ?, prioridade = ?, status = ?, usuario_id = ?
       WHERE id = ?`,
      [descricao.trim(), setor.trim(), prioridade, status, usuario_id, id],
    );

    const tarefaAtualizada = await get(
      `SELECT tasks.*, users.nome AS usuario_nome, users.email AS usuario_email
       FROM tasks JOIN users ON users.id = tasks.usuario_id
       WHERE tasks.id = ?`,
      [id],
    );
    res.json(tarefaAtualizada);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao atualizar tarefa.', detail: error.message });
  }
});

app.patch('/api/tasks/:id/status', async (req, res) => {
  const { status } = req.body;
  const { id } = req.params;

  if (!statusPermitido.includes(status)) {
    return res.status(400).json({ message: 'Status inválido.' });
  }

  try {
    const existente = await get('SELECT id FROM tasks WHERE id = ?', [id]);
    if (!existente) {
      return res.status(404).json({ message: 'Tarefa não encontrada.' });
    }

    await run('UPDATE tasks SET status = ? WHERE id = ?', [status, id]);
    const tarefaAtualizada = await get('SELECT * FROM tasks WHERE id = ?', [id]);
    res.json(tarefaAtualizada);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao alterar status.', detail: error.message });
  }
});

app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const existente = await get('SELECT id FROM tasks WHERE id = ?', [id]);
    if (!existente) {
      return res.status(404).json({ message: 'Tarefa não encontrada.' });
    }

    await run('DELETE FROM tasks WHERE id = ?', [id]);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: 'Erro ao excluir tarefa.', detail: error.message });
  }
});

initialize()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor disponível em http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Falha ao iniciar o banco de dados', error);
    process.exit(1);
  });

