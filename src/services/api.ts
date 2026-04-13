import axios from 'axios';

// API base URL - point to Apache/PHP backend
// Use window.location.origin to support access from other devices on the network
const baseURL = process.env.REACT_APP_API_BASE_URL || `${window.location.origin}/api`;

export const api = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Set auth token
export const setAuthToken = (token: string | null) => {
    if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        api.defaults.headers.common['X-Auth-Token'] = token;
        localStorage.setItem('authToken', token);
    } else {
        delete api.defaults.headers.common['Authorization'];
        delete api.defaults.headers.common['X-Auth-Token'];
        localStorage.removeItem('authToken');
    }
};

// Initialize from localStorage
const existingToken = localStorage.getItem('authToken');
if (existingToken) setAuthToken(existingToken);

// Auth API
export const authAPI = {
    login: (username: string, password: string) =>
        api.post('/auth/login.php', { username, password }),
    register: (name: string, username: string, password: string, email?: string) =>
        api.post('/auth/register.php', { name, username, password, email }),
    checkSession: () => api.get('/auth/me.php'),
    logout: () => {
        setAuthToken(null);
        return Promise.resolve();
    },
    updateProfile: (data: { username?: string; password?: string; current_password?: string }) =>
        api.post('/auth/update_profile.php', data)
};

// Puzzles API
export const puzzlesAPI = {
    getBanks: () => api.get('/puzzles/banks.php'),
    getNextPuzzle: (bankId: number) => api.get(`/puzzles/next.php?bank_id=${bankId}`),
    submitAnswer: (puzzleId: number, move: string, individualTime?: number | null, cumulativeTime?: number | null) =>
        api.post('/puzzles/submit.php', {
            puzzle_id: puzzleId,
            move,
            time_taken: individualTime,
            session_time: cumulativeTime
        }),
    getHistory: (bankId?: number) =>
        api.get(`/puzzles/history.php${bankId ? `?bank_id=${bankId}` : ''}`),
    resetBank: (bankId: number) => api.post('/puzzles/reset.php', { bank_id: bankId })
};

// Admin API
export const adminAPI = {
    getStats: () => api.get('/admin/stats.php'),
    createBank: (name: string, description: string, difficulty: string, timeLimit: number) =>
        api.post('/admin/create_bank.php', { name, description, difficulty, timeLimit }),
    addPuzzle: (bankId: number, fen: string, solution: string, hint: string, instruction: string, explanation: string) =>
        api.post('/admin/add_puzzle.php', { bank_id: bankId, fen, solution, hint, instruction, explanation }),
    getPuzzles: (bankId: number) =>
        api.get(`/admin/get_puzzles.php?bank_id=${bankId}`),
    updatePuzzle: (puzzleId: number, data: { fen?: string; solution?: string; hint?: string; instruction?: string; explanation?: string }) =>
        api.post('/admin/update_puzzle.php', { puzzle_id: puzzleId, ...data }),
    deleteBank: (bankId: number) =>
        api.post('/admin/delete_bank.php', { bank_id: bankId }),
    deletePuzzle: (puzzleId: number) =>
        api.post('/admin/delete_puzzle.php', { puzzle_id: puzzleId }),
    getStudents: () =>
        api.get('/admin/get_students.php'),
    getStudentHistory: (studentId: number) =>
        api.get(`/admin/get_student_history.php?student_id=${studentId}`),
    updateStudent: (studentId: number, data: { username?: string; password?: string }) =>
        api.post('/admin/update_student.php', { student_id: studentId, ...data })
};

export default api;
