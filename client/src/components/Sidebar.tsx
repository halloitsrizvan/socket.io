import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { User } from '../types';
import api from '../api/axios';
import { Search, LogOut, Users, MessageSquare } from 'lucide-react';

interface SidebarProps {
    selectedChat: { id: string; name: string } | null;
    setSelectedChat: (chat: { id: string; name: string } | null) => void;
}

export default function Sidebar({ selectedChat, setSelectedChat }: SidebarProps) {
    const [users, setUsers] = useState<User[]>([]);
    const { user: currentUser, logout } = useAuth();
    const { onlineUsers } = useSocket();

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const { data } = await api.get('/chat/users');
                setUsers(data);
            } catch (error) {
                console.error('Failed to load users', error);
            }
        };
        fetchUsers();
    }, []);

    return (
        <div className={`w-full md:w-80 h-full flex-col bg-gray-900 md:border-r border-gray-800 flex-shrink-0 ${selectedChat ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <div className="bg-blue-600/20 p-2 rounded-lg">
                        <MessageSquare className="h-5 w-5 text-blue-500" />
                    </div>
                    <span className="font-bold text-xl text-white">ChatApp</span>
                </div>
            </div>

            <div className="p-4">
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search users..."
                        className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block pl-10 p-2.5 transition-colors"
                    />
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide px-3 py-2 space-y-1 mt-2">
                <div
                    onClick={() => setSelectedChat({ id: 'global', name: 'Global Chat' })}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedChat?.id === 'global' ? 'bg-blue-600 text-white' : 'hover:bg-gray-800 text-gray-300'}`}
                >
                    <div className="h-10 w-10 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                        <Users className="h-5 w-5 text-blue-400" />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                        <p className="text-sm font-medium truncate">Global Chat</p>
                        <p className="text-xs text-gray-400 truncate">Chat with everyone</p>
                    </div>
                </div>

                <div className="mt-4 mb-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Direct Messages
                </div>

                {users.map((u) => {
                    // Generate unique room ID for direct message (sorting guarantees same ID for both users)
                    const isOnline = onlineUsers.includes(u._id);
                    const roomId = [currentUser?._id, u._id].sort().join('_');

                    return (
                        <div
                            key={u._id}
                            onClick={() => setSelectedChat({ id: roomId, name: u.name })}
                            className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedChat?.id === roomId ? 'bg-blue-600 text-white' : 'hover:bg-gray-800 text-gray-300'}`}
                        >
                            <div className="relative">
                                <div className="h-10 w-10 rounded-full bg-gray-700 flex items-center justify-center text-sm font-medium flex-shrink-0 border border-gray-600 shadow-sm">
                                    {u.name.charAt(0).toUpperCase()}
                                </div>
                                {/* Online Badge */}
                                {isOnline && (
                                    <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 ring-2 ring-gray-900" />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{u.name}</p>
                                <p className="text-xs text-gray-400 truncate">{isOnline ? 'Online' : 'Offline'}</p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* User profile and Logout */}
            <div className="p-4 border-t border-gray-800 bg-gray-900">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 min-w-0">
                        <div className="h-10 w-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold flex-shrink-0 border border-indigo-500/20 shadow-sm">
                            {currentUser?.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{currentUser?.name}</p>
                            <p className="text-xs text-gray-400 truncate">{currentUser?.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                        title="Logout"
                    >
                        <LogOut className="h-5 w-5" />
                    </button>
                </div>
            </div>
        </div>
    );
}
