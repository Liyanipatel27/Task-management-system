import React from 'react';

/**
 * StatusIndicator
 * Visual dot component representing user availability:
 * Red: Meetings/Busy/DND
 * Yellow: Away/Tab Switch
 * Green: Active/Online
 * Grey: Offline
 */
const StatusIndicator = ({ status, size = '12px', border = '2px solid white' }) => {
    const getStatusColor = (status) => {
        switch (String(status).toLowerCase()) {
            case 'online':
                return '#44b700'; // Green
            case 'away':
            case 'be right back':
                return '#ffb100'; // Yellow
            case 'meeting':
            case 'busy':
            case 'dnd':
            case 'presenting':
            case 'in a call':
                return '#f44336'; // Red
            case 'offline':
            default:
                return '#bdbdbd'; // Grey
        }
    };

    const color = getStatusColor(status);

    return (
        <span
            style={{
                width: size,
                height: size,
                backgroundColor: color,
                borderRadius: '50%',
                display: 'inline-block',
                border: border,
                boxShadow: '0 0 0 1px rgba(0,0,0,0.1)',
                transition: 'background-color 0.3s ease'
            }}
            title={status || 'Unknown'}
        />
    );
};

export default StatusIndicator;
