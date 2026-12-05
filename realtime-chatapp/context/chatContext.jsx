import { createContext, useContext, useEffect, useState } from "react";
import { AuthContext } from "./authContext";
import toast from "react-hot-toast";


export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {

    const [messages, setMessages] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [unseenMessages, setUnseenMessages] = useState({});

    const { socket, axios } = useContext(AuthContext);

    //function to get all user for sidebar
    const getUser = async () => {
        try {
            const { data } = await axios.get('/api/messages/users');
            if (data.success) {
                setUsers(data.users);
                setUnseenMessages(data.unseenMessages || {});
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
        }
    }

    //function to get msg for selected user
    const getMessages = async (userId) => {
        try {
            const { data } = await axios.get(`/api/messages/${userId}`);
            if (data.success) {
                setMessages(data.messages);
            }
        } catch (error) {
            toast.error(error.messages);
        }
    }

    //function to send msg for selected user
    const sendMessages = async (messageData) => {
        try {
            if (!selectedUser) return;
            const { data } = await axios.post(`/api/messages/send/${selectedUser._id}`, 
                messageData);
            if (data.success) {
                setMessages((prevMessages) => [...prevMessages, data.newMessage]);
            } else {
                toast.error(data.messages);
            }
        } catch (error) {
            toast.error(error.messages);
        }
    }

    //function to subscribe to msg for selected user
    const subscribeToMessage = async () => {
        if (!socket) return;
        socket.on('newMessage', (newMessage) => {
            if (selectedUser && newMessage.senderId === selectedUser._id) {
                newMessage.seen = true;
                setMessages((prevMessages) => [...prevMessages, newMessage]);
                axios.put(`/api/messages/mark/${newMessage._id}`);
            } else {
                setUnseenMessages((prev) => ({
                    ...prev,
                    [newMessage.senderId]:
                        (prev[newMessage.senderId] || 0) + 1
                }));
            }
        });
    }

    //function to Unsubscribe to msg 
    const unsubscribeFromMessage = async () => {
        if (socket) socket.off('newMessage');
    }

    useEffect(() => {
        subscribeToMessage();
        return () => unsubscribeFromMessage();
    }, [socket, selectedUser])

    const value = {
        messages,
        users,
        selectedUser,
        setSelectedUser,
        getUser,
        sendMessages,
        unseenMessages,
        setUnseenMessages,
        getMessages
    }

    return (
        <ChatContext.Provider value={value}>
            {children}
        </ChatContext.Provider>
    )
}