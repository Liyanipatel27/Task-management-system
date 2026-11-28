const axios = require('axios');

async function test() {
    const baseURL = 'http://localhost:5000/api';
    console.log('Testing Activities at', baseURL);
    
    try {
        // 1. Login
        console.log('Logging in...');
        const loginRes = await axios.post(`${baseURL}/auth/login`, {
            email: 'lavp.yiion@gmail.com',
            password: 'abc@123'
        });
        
        const token = loginRes.data.token;
        console.log('Login successful. Token acquired.');
        
        // 2. Fetch Activities
        console.log('Fetching activities...');
        const actRes = await axios.get(`${baseURL}/activities`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        console.log('Result count:', actRes.data.data.length);
        if (actRes.data.data.length > 0) {
            console.log('Sample Activity:', JSON.stringify(actRes.data.data[0], null, 2));
        }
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
