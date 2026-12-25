const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Todo = require('../model/model');

//aficher tous les todos
router.get('/todos', async (req, res) => {
    try {
        const todos = await Todo.find();                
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
        const todo = await Todo.findById(req.params.id);
        if (!todo) {
            return res.status(404).json({ message: 'Todo not found' });
        }
        res.json(todo);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
//creer un nouveau todo
router.post('/todos/new', async (req, res) => {
    const todo = new Todo({
        name: req.body.name,
        description: req.body.description,
        done: req.body.done,
        creation_date: req.body.creation_date,
        end_date: req.body.end_date
    });
    try {
        const newTodo = await todo.save();
        res.status(201).json(newTodo);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
    });
// Supprimer un todo
router.delete('/todos/delete/:id', async (req, res) => {
    try {
        const todo = await Todo.findById(req.params.id);
        if (!todo) {
            return res.status(404).json({ message: 'Todo not found' });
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
        const todo = await Todo.findById(req.params.id);
        if (!todo) {
            return res.status(404).json({ message: 'Todo not found' });
        }
        todo.name = req.body.name ?? todo.name;
        todo.description = req.body.description ?? todo.description;
        todo.done = req.body.done ?? todo.done;
        todo.creation_date = req.body.creation_date ?? todo.creation_date;
        todo.end_date = req.body.end_date ?? todo.end_date;
        const updatedTodo = await todo.save();
        res.json(updatedTodo);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});



router.use(express.json());
module.exports = router;