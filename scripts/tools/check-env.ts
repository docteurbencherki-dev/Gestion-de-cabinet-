if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
  console.log('GOOGLE_SERVICE_ACCOUNT_JSON exists (length: ' + process.env.GOOGLE_SERVICE_ACCOUNT_JSON.length + ')');
} else {
  console.log('GOOGLE_SERVICE_ACCOUNT_JSON is NOT set');
}
if (process.env.GEMINI_API_KEY) {
  console.log('GEMINI_API_KEY exists');
}
