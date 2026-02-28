import { io, Socket } from 'socket.io-client';

const URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

class SocketService {
    private socket: Socket | null = null;

    connect() {
        if (!this.socket) {
            this.socket = io(URL, {
                withCredentials: true, // Ensure cookies are sent (for HttpOnly JWT)
                autoConnect: false,    // We manually connect after login
            });

            this.socket.on('connect_error', (error) => {
                console.error('Socket Connection Error:', error);
            });
        }

        if (!this.socket.connected) {
            this.socket.connect();
        }

        return this.socket;
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    getSocket() {
        return this.socket;
    }
}

export const socketService = new SocketService();
