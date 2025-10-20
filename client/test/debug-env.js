// Debug script to check environment variables
console.log('Environment Variables:');
console.log('NEXT_PUBLIC_CHALLENGE_SERVICE_URL:', process.env.NEXT_PUBLIC_CHALLENGE_SERVICE_URL);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('All env vars starting with NEXT_PUBLIC:', Object.keys(process.env).filter(key => key.startsWith('NEXT_PUBLIC')));
