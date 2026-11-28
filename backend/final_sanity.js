const axios = require('axios');

async function test() {
    const baseURL = 'http://localhost:5000/api';
    console.log('Final SANITY CHECK at', baseURL);
    
    try {
        // Test Admin
        console.log('Logging in as ADMIN (dishp.yiion@gmail.com)...');
        const adminRes = await axios.post(`${baseURL}/auth/login`, {
            email: 'dishp.yiion@gmail.com',
            password: 'Admin@123'
        });
        const adminToken = adminRes.data.token;
        console.log('Admin Login OK.');

        console.log('Fetching activities as Admin...');
        const actAdmin = await axios.get(`${baseURL}/activities`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        console.log('Admin Activities Count:', actAdmin.data.length);

    } catch (err) {
        console.error('FAIL!');
        if (err.response) {
            console.error('Status:', err.response.status);
            console.error('Data:', JSON.stringify(err.response.data, null, 2));
        } else {
            console.error(err.message);
        }
    }
}

test();
