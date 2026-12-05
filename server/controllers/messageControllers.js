import Message from "../models/Message.js";
import User from "../models/User.js";
import cloudinary from "../lib/cloudinary.js";
import { io, userSocketMap } from "../server.js";

// Get all user except the logged in user
// export const getUsersForSidebar = async (req, res) => {
//     try {
//         console.log("1. Sidebar API called");
//         console.log("2. Logged in user:", req.user);
//         const userId = req.user._id;
//         const filteredUser = await User.find({
//             _id: { $ne: userId }
//         }).select('-password');
//         //Count number of message not seen
//         const unseenMessages  = {};
//         const promises = filteredUser.map(async (user) => {
//             const messages = await Message.find({
//                 senderId: user._id,
//                 receiverId: userId,
//                 seen: false
//             });
//             if (messages.length > 0) {
//                 unseenMessage[user._id.toString()] = messages.length;
//             }
//         });
//         await Promise.all(promises);
//         console.log("4. Sidebar data ready");
//         return res.json({
//             success: true,
//             users: filteredUser,
//             unseenMessages
//         });
//     } catch (error) {
//         console.error("SIDEBAR ERROR:", error);
//         return res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// }
export const getUsersForSidebar = async (req, res) => {
    try {
        // Get logged-in user ID
        const userId = req.user._id;

        // Get all users except logged-in user
        const users = await User.find({
            _id: { $ne: userId }
        }).select('-password');

        // Store unseen message counts
        const unseenMessages = {};

        // Get unseen messages for each user
        await Promise.all(
            users.map(async (user) => {
                const messages = await Message.find({
                    senderId: user._id,
                    receiverId: userId,
                    seen: false
                });

                if (messages.length > 0) {
                    unseenMessages[user._id.toString()] = messages.length;
                }
            })
        );

        // Send response
        return res.status(200).json({
            success: true,
            users,
            unseenMessages
        });

    } catch (error) {
        console.error("SIDEBAR ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


//Get all messages for selected user
export const getMessage = async (req, res) => {
    try {
        const { id: selectedUserId } = req.params;
        const myId = req.user._id;
        const messages = await Message.find({
            $or: [
                { senderId: myId, receiverId: selectedUserId },
                { senderId: selectedUserId, receiverId: myId },
            ]
        });
        await Message.updateMany(
            { senderId: selectedUserId, receiverId: myId },
            { seen: true }
        );
        return res.json({
            success: true,
            messages
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

//api to mark message as seen using message id
export const markMessageAsSeen = async (req, res) => {
    try {
        const { id } = req.params;
        await Message.findByIdAndUpdate(id, { seen: true });
        return res.json({
            success: true,
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

//Send message to selected user
export const sendMessage = async (req, res) => {
    try {
        const { text, image } = req.body;
        const receiverId = req.params.id;
        const senderId = req.user._id;
        let imageUrl;
        if (image) {
            const uploadResponse = await cloudinary.uploader.upload(image);
            imageUrl = uploadResponse.secure_url;
        }
        const newMessage = await Message.create({
            senderId,
            receiverId,
            text,
            image: imageUrl
        });

        //Emit the new message to the receiver's socket
        const receiverSocketId = userSocketMap[receiverId];
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('newMessage', newMessage);
        }

        return res.json({
            success: true,
            newMessage
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}