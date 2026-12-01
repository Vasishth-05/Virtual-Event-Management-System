const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user')

const registerUser = async (req,res,next) => {
    
    try {
        const {name,email,password} = req.body;

        if(!name || !email || !password){
            return res.status(400).json({
                message: 'Please provide name, email, password'
            })
        }

        const normalizedEmail = email.trim().tolowerCase();

        const existingUser = await User.findOne({
            email:normalizedEmail
        })

        const hashedPassword = await bcrypt.hash(password,12);

        const user = await User.create({
            name,
            email:normalizedEmail,
            password:hashedPassword
        })

        return res.status(201).json({
            message: 'User Registered successfully',
            user : {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })
    } catch (error) {

        return res.status(500).json({
            message: 'Internal server error',
        })
        
        console.error(error)
    }

}

const loginUser = async (req,res,next) => {
    
    try {
        const {name,email,password} = req.body;

        if(!name||!email||!password){
            return res.status(400).json({
                message: 'Please provide name or email and password'
            })
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email:normalizedEmail
        }).select('+password');

        if(!user){
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        const isMatch = await bcrypt.compare(password,user.password);

        if(!isMatch){
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        const token = jwt.sign(
            {
                id:user._id,
                role:user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn:'1d'
            }
        )

        return res.status(200).json({
                message: 'Login successful',
                token,
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            });
    } catch (error) {
        
        return res.status(500).json({
            message: 'Internal server error',
        })
        
        console.error(error)

    }
}

module.exports = {
    registerUser,
    loginUser
}