import dotenv from 'dotenv';
dotenv.config({ path: new URL('../../../.env', import.meta.url).pathname.replace(/^\/(?:[A-Za-z]:)/, p => p.slice(1)) });
