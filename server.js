require('dotenv').config();
const express = require('express');
const connectDB = require('./config/db.js');
const app = express()

const { protect } = require('./middleware/authMiddleware');
const { authorizeRoles } = require('./middleware/roleMiddleware');

const port = process.env.PORT || 5000

app.use(express.json())

app.get('/', (req,res) => {
    res.send('Virtual Event Management API is running!')
});


const startServer = async () => {
    await connectDB();

    app.listen(port,()=>{
        console.log(`Server is running on port ${port}`);
    })
}

startServer();