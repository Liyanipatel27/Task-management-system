import React, { useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';
import usePresence from '../../hooks/usePresence';

/**
 * PresenceManager
 * Global wrapper to mount the usePresence hook and ensure tracking runs everywhere.
 */
const PresenceManager = ({ children }) => {
    const { user } = useContext(AuthContext);
    
    // Automatically join and start heartbeats for logged-in users
    usePresence(user?.id);

    return (
        <React.Fragment>
            {children}
        </React.Fragment>
    );
};

export default PresenceManager;
