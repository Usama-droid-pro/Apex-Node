import axios from 'axios';

export const getOllamaClient = () => {
    return axios.create({
        baseURL: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434/api',
        headers: {
            'Content-Type': 'application/json'
        }
    });
};
