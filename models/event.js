const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    title: {
        type:String,
        required:true,
        trim: true
    },
    description: {
        type:String,
        required:true,
    },
    date: {
        type:Date,
        required:true
    },
    time: {
        type:String,
        required:true
    },
    organizer: {
        type: mongoose.Schema.Types.ObjectId,
        ref:'User',
        required: true
    },
    participants: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref:'User'
        }
    ]
},{timestamps:true});

const Event = mongoose.model('Event',eventSchema);

module.exports = Event;