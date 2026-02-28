import { useState } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';

export default function ChatPage() {
    const [selectedChat, setSelectedChat] = useState<{ id: string; name: string } | null>(null);

    return (
        <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
            {/* Sidebar for Users / Rooms */}
            <Sidebar selectedChat={selectedChat} setSelectedChat={setSelectedChat} />

            {/* Main Chat Area */}
            <div className={`flex-1 flex flex-col h-full bg-gray-800 md:border-l border-gray-700 ${selectedChat ? 'flex' : 'hidden md:flex'}`}>
                <ChatWindow selectedChat={selectedChat} onBack={() => setSelectedChat(null)} />
            </div>
        </div>
    );
}
