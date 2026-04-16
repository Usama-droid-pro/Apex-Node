import axios from 'axios';
import config from '@config/index';

export const getDeepseekClient = () => {
    const apiKey = config.ai.deepseek.apiKey;
    if (!apiKey) throw new Error('DEEPSEEK_API_KEY is not set in environment variables');
    
    return axios.create({
        baseURL: 'https://api.deepseek.com',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        }
    });
};
