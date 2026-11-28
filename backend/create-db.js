const mysql = require('mysql2/promise');

async function initializeDatabase() {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'root'
        });
        await connection.query('CREATE DATABASE IF NOT EXISTS task_management_db;');
        console.log('Database task_management_db verified and created!');
        await connection.end();
    } catch (error) {
        console.error('Failed to create database:', error);
    }
}

initializeDatabase();
