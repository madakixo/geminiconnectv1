
import React from 'react';

const LoadingSpinner: React.FC<{ size?: number }> = ({ size = 8 }) => {
    return (
        <div className="flex justify-center items-center p-4">
            <div className={`animate-spin rounded-full h-${size} w-${size} border-b-2 border-cyan-400`}></div>
        </div>
    );
};

export default LoadingSpinner;
