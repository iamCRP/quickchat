import { createContext, useEffect, useState } from "react";
import axios from 'axios';
import toast from "react-hot-toast";
import { io } from 'socket.io-client'

const backendUrl = import.meta.env.VITE_BACKEND_URL;
axios.defaults.baseURL = backendUrl;

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [token, setToken] = useState(localStorage.getItem('token'));
    const [authUser, setAuthUser] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);

    //check if user authenticated & set user data & connect socket.io
    const checkAuth = async () => {
        try {
            const { data } = await axios.get('/api/auth/check');
            if (data.success) {
                setAuthUser(data.user);
                connectSocket(data.user);
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    //Login function to handle user authentication & socket connection
    const login = async (state, credentials) => {
        try {
            const { data } = await axios.post(`/api/auth/${state}`, credentials);
            if (data.success) {
                setAuthUser(data.userData);
                connectSocket(data.userData);
                axios.defaults.headers.common['token'] = data.token;
                setToken(data.token);
                localStorage.setItem('token', data.token);
                toast.success(data.message);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            console.log("LOGIN ERROR:", error.response?.data || error);
            toast.error(
                error.response?.data?.message || error.message
            );
        }
    }

    //Logout function to handle user logout & socket connection
    const logout = async () => {
        localStorage.removeItem('token');
        setToken(null);
        setAuthUser(null);
        setOnlineUsers([]);
        axios.defaults.headers.common['token'] = null;
        toast.success('Logged out successfully');
        socket?.disconnect();
    }

    //Update profile function 
    const updateProfile = async (body) => {
        try {
            const { data } = await axios.put('/api/auth/profile', body);
            if (data.success) {
                setAuthUser(data.user);
                toast.success('Profile update successfully');
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    //connect socket func to handle socket connection & online user update
    // const connectSocket = (userData) => {
    //     if (!userData || socket?.connected) return;
    //     const newSocket = io(backendUrl, {
    //         query: {
    //             userid: userData._id,
    //         }
    //     });
    //     newSocket.connect();
    //     setSocket(newSocket);

    //     newSocket.on('getOnlineUser', (userId) => {
    //         console.log("Online users:", userId);
    //         setOnlineUsers(userId);
    //     });
    // }

    const connectSocket = (userData) => {
        if (!userData?._id || socket?.connected) return;

        const newSocket = io(backendUrl, {
            query: {
                userid: String(userData._id)
            }
        });

        setSocket(newSocket);

        newSocket.on("connect", () => {
            console.log("Socket connected:", newSocket.id);
        });

        newSocket.on("getOnlineUsers", (userIds) => {
            console.log("Received online users:", userIds);
            setOnlineUsers(userIds.map(String));
        });

        newSocket.on("connect_error", (error) => {
            console.log("Socket connection error:", error.message);
        });
    };


    useEffect(() => {
        if (token) {
            axios.defaults.headers.common['token'] = token;
        }
        checkAuth();
    }, []);

    const value = {
        axios,
        authUser,
        onlineUsers,
        socket,
        login,
        logout,
        updateProfile
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )

}