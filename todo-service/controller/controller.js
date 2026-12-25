const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Todo = require('../model/model');
const User = require('../model/user.model');
const { processDeadlinesForUsers } = require('./notification.controller');
const { isMailerConfigured } = require('../services/mailer.service');

function triggerUserDeadlineCheck(user) {
    if (!user || !isMailerConfigured()) {
        return;
    }
    processDeadlinesForUsers([user])
        .then((summary) => {
            if (summary.emailsSent > 0) {
                console.log('[AUTO-REMINDER ON SAVE]', user.login, summary);
            }
        })
        .catch((err) => {
            console.error('[AUTO-REMINDER ON SAVE ERROR]', err.message);
        });
}

async function getAuthenticatedUser(req) {
    const authHeader = req.headers['authorization'] || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = (req.headers['x-auth-token'] || bearerToken || '').toString().trim();
    if (!token) {
        return null;
    }
    return User.findOne({ token });
}

//aficher tous les todos (filtrés par utilisateur si un token est fourni)
router.get('/todos', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        const query = user ? { userLogin: user.login } : {};
        const todos = await Todo.find(query);
        res.json(todos);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }

});
//afficher un todo par son identifiant
router.get('/todos/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Todo not found' });
        }
        const user = await getAuthenticatedUser(req);
        const todo = await Todo.findById(req.params.id);
        if (!todo) {
            return res.status(404).json({ message: 'Todo not found' });
        }
        if (user && todo.userLogin && todo.userLogin !== user.login) {
            return res.status(403).json({ message: 'Access denied' });
        }
        res.json(todo);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
//creer un nouveau todo
router.post('/todos/new', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        const todo = new Todo({
            name: req.body.name,
            description: req.body.description,
            done: req.body.done,
            creation_date: req.body.creation_date,
            end_date: req.body.end_date,
            userLogin: user ? user.login : (req.body.userLogin || null)
        });
        const newTodo = await todo.save();
        res.status(201).json(newTodo);
        triggerUserDeadlineCheck(user);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});
// Supprimer un todo
router.delete('/todos/delete/:id', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        const todo = await Todo.findById(req.params.id);
        if (!todo) {
            return res.status(404).json({ message: 'Todo not found' });
        }
        if (user && todo.userLogin && todo.userLogin !== user.login) {
            return res.status(403).json({ message: 'Access denied' });
        }
        await todo.deleteOne();
        res.json({ message: 'Todo deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/// Mettre à jour un todo
router.put('/todos/update/:id', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        const todo = await Todo.findById(req.params.id);
        if (!todo) {
            return res.status(404).json({ message: 'Todo not found' });
        }
        if (user && todo.userLogin && todo.userLogin !== user.login) {
            return res.status(403).json({ message: 'Access denied' });
        }
        const prevEndTime = todo.end_date ? new Date(todo.end_date).getTime() : null;
        todo.name = req.body.name ?? todo.name;
        todo.description = req.body.description ?? todo.description;
        todo.done = req.body.done ?? todo.done;
        todo.creation_date = req.body.creation_date ?? todo.creation_date;
        todo.end_date = req.body.end_date ?? todo.end_date;
        const nextEndTime = todo.end_date ? new Date(todo.end_date).getTime() : null;
        if (prevEndTime !== nextEndTime) {
            todo.notified48h = false;
            todo.notified24h = false;
        }
        todo.userLogin = req.body.userLogin ?? todo.userLogin ?? (user ? user.login : null);
        const updatedTodo = await todo.save();
        res.json(updatedTodo);
        if (!updatedTodo.done) {
            triggerUserDeadlineCheck(user);
        }
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});



router.use(express.json());
module.exports = router;
