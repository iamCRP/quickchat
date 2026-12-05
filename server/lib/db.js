import mongoose from 'mongoose';

// Connect to MongoDB
export const connectDB = async () => {
    try {
        mongoose.connection.on('connected', () => {
            console.log('Database connected successfully');
        });

        await mongoose.connect(`${process.env.MONGODB_URL}/chat-app`);

    } catch (error) {
        console.log('MongoDB Connection Error:', error.message);
    }
};