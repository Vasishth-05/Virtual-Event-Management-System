
require('dotenv').config();

const connectDB = require('./config/db.js');
const app = require('./app.js');

const port = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
};

startServer();
