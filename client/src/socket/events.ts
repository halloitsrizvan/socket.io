export const EVENTS = {
    USER_CONNECTED: 'user:connected',
    USER_DISCONNECTED: 'user:disconnected',
    USER_ONLINE: 'user:online',
    USER_OFFLINE: 'user:offline',
    USER_TYPING: 'user:typing',
    USER_STOP_TYPING: 'user:stopTyping',
    JOIN_ROOM: 'room:join',
    LEAVE_ROOM: 'room:leave',
    NEW_MESSAGE: 'message:new',
    RECEIVE_MESSAGE: 'message:receive',
    ERROR: 'error'
} as const;
