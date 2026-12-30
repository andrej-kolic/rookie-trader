import '@testing-library/jest-dom/vitest';

// The router scrolls to the top on every new page, which jsdom can't do.
window.scrollTo = () => undefined;
