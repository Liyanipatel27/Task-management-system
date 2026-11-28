const axios = require('axios');

async function test() {
    const baseURL = 'http://localhost:5001/api';
    console.log('Testing Manager Calendar at', baseURL);
    
    try {
        // 1. Login
        console.log('Logging in...');
        const loginRes = await axios.post(`${baseURL}/auth/login`, {
            email: 'lavp.yiion@gmail.com',
            password: 'abc@123'
        });
        
        const token = loginRes.data.token;
        console.log('Login successful. Token acquired.');
        
        // 2. Fetch Calendar
        console.log('Fetching calendar...');
        const calRes = await axios.get(`${baseURL}/manager/calendar`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        console.log('Result:', JSON.stringify(calRes.data, null, 2));
    } catch (err) {
        console.error('ERROR OCCURRED!');
        if (err.response) {
            console.error('Status:', err.response.status);
            console.error('Data:', JSON.stringify(err.response.data, null, 2));
        } else {
            console.error(err.message);
        }
    }
}

test();
