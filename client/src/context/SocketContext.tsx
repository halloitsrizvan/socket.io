import React, { createContext, useContext, useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { socketService } from '../socket/socket';
import { useAuth } from './AuthContext';
import { EVENTS } from '../socket/events';

interface SocketContextType {
    socket: Socket | null;
    onlineUsers: string[];
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    const { user, loading } = useAuth();

    useEffect(() => {
        if (loading) return;

        if (user) {
            // Connect socket after authentication
            const newSocket = socketService.connect();
            setSocket(newSocket);

            // Listener for online users updates
            newSocket.on(EVENTS.USER_ONLINE, (users: string[]) => {
                setOnlineUsers(users);
            });

            newSocket.on(EVENTS.USER_OFFLINE, (users: string[]) => {
                setOnlineUsers(users);
            });

            // Handle socket disconnection cleanly on component unmount
            return () => {
                // Optionally remove listeners
                newSocket.off(EVENTS.USER_ONLINE);
                newSocket.off(EVENTS.USER_OFFLINE);
                socketService.disconnect();
                setSocket(null);
            };
        } else {
            // If user logs out, disconnect socket
            socketService.disconnect();
            setSocket(null);
            setOnlineUsers([]);
        }
    }, [user, loading]);

    return (
        <SocketContext.Provider value={{ socket, onlineUsers }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => {
    const context = useContext(SocketContext);
    if (context === undefined) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
};
