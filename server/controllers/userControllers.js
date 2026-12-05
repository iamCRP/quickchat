import cloudinary from "../lib/cloudinary.js";
import { generateToken } from "../lib/utils.js";
import User from "../models/User.js";
import bcrypt from 'bcryptjs';

//SingUp 
export const haendleSingup = async (req, res) => {
    const { fullName, email, password, profileBio } = req.body;
    try {
        // Check required fields
        if (!fullName || !email || !password || !profileBio) {
            return res.status(400).json({
                success: false,
                message: 'Missing Details'
            });
        }
        // Check existing user
        const user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({
                success: false,
                message: 'Account already exists'
            });
        }
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        // Create new user
        const newUser = await User.create({
            fullName, email, password: hashedPassword, profileBio
        });

        const token = generateToken(newUser._id);

        return res.status(201).json({
            success: true,
            userData: newUser,
            token,
            message: 'Account created successfully'
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

//Login
export const haendleLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        // Find user
        const userData = await User.findOne({ email });
        if (!userData) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, userData.password);
        if (!isPasswordCorrect) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email or password'
            });
        }
        // Generate token
        const token = generateToken(userData._id);
        return res.json({
            success: true,
            userData,
            token,
            message: 'Login successfully'
        });
    } catch (error) {
        console.log("LOGIN ERROR:", error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

//Controller to check if user is authenticated
export const checkAuth = (req, res) => {
    return res.json({
        success: true,
        user: req.user
    });
}

//Controller to update user profile details
// export const updateProfile = async (req, res) => {
//     try {
//         const { profilePic, fullName, profileBio } = req.body;
//         const userId = req.user._id;
//         let updateUser;
//         if (!profilePic) {
//             updateUser = await User.findByIdAndUpdate(userId, { profileBio, fullName },
//                 { new: true });
//         } else {
//             const upload = await cloudinary.uploader.upload(profilePic);
//             updateUser = await User.findByIdAndUpdate(userId,
//                 { profilePic: upload.secure_url, profileBio, fullName },
//                 { new: true });
//         }
//         return res.json({
//             success: true,
//             updateUser,
//             message: 'Profile Update successfully'
//         });
//     } catch (error) {
//         console.error("UPDATE PROFILE ERROR:", error);
//         return res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// }

export const updateProfile = async (req, res) => {
    try {
        const { profilePic, fullName, profileBio } = req.body;
        const userId = req.user._id;

        let updateData = {
            fullName,
            profileBio
        };

        if (profilePic) {
            const upload = await cloudinary.uploader.upload(profilePic, {
                folder: 'chat-app-profiles',
                resource_type: 'image'
            });
            console.log("Cloudinary upload successful:", upload.secure_url);
            updateData.profilePic = upload.secure_url;
        }

        const updateUser = await User.findByIdAndUpdate(
            userId,
            updateData,
            { new: true }
        );

        return res.json({
            success: true,
            user: updateUser,
            message: 'Profile updated successfully'
        });

    } catch (error) {
        console.error("Cloudinary error:", error);
        console.error("Cloudinary response:", error.response);

        return res.status(500).json({
            success: false,
            message: error.message,
            cloudinaryError: error.response?.data || null
        });
    }
};

