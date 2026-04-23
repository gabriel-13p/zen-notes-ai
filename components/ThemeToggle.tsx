
import React from 'react';
import { useTheme } from '../hooks/useTheme';

const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative inline-flex items-center h-6 rounded-full w-11 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-950"
    >
      <span className="sr-only">Cambiar tema</span>
      <span
        className={`${
          theme === 'dark' ? 'bg-primary-600' : 'bg-gray-200'
        } absolute w-full h-full rounded-full`}
      />
      <span
        className={`${
          theme === 'dark' ? 'translate-x-6' : 'translate-x-1'
        } inline-block w-4 h-4 transform bg-white rounded-full transition-transform duration-200`}
      />
    </button>
  );
};

export default ThemeToggle;