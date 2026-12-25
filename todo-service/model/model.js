const mongoose = require("mongoose");

const todoSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true  
    },
    done: {
        type: Boolean,
        default: false
    },
    creation_date: {
        type: Date,
        default: Date.now
    },
    end_date: {
        type: Date,
    
    }
})
const Todo = mongoose.model("Todo", todoSchema);
module.exports = Todo;